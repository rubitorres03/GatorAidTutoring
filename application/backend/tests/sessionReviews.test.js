// API tests for a student's sessions (GET /api/me/appointments and
// GET /api/me/appointments/:id) and rating a tutor after a Completed session
// (POST /api/reviews/appointments/:appointmentId). Every mock Completed
// session already has a review, so a temporary Completed session is added
// for account 7 and removed afterwards, with its review, so the tests can be
// rerun.
//
// Run: npm test   (from application/backend)

const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const db = require("../db");
const { loginAs, asGuest } = require("./helpers");

let newApptId;

before(async () => {
    const [result] = await db.execute(
        `INSERT INTO APPOINTMENT
         (student_account_id, tutor_account_id, tutor_listing_id, appointment_date,
          appointment_time, session_length, appointment_status)
         VALUES (7, 2, 1, '2026-11-02', '10:00:00', 60, 'Completed')`
    );
    newApptId = result.insertId;
});

// Close the MySQL pool even when cleanup fails, so the test run can exit
after(async () => {
    try {
        await db.execute("DELETE FROM REVIEW WHERE appointment_id = ?", [newApptId]);
        await db.execute("DELETE FROM APPOINTMENT WHERE appointment_id = ?", [newApptId]);
    } finally {
        await db.end();
    }
});

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}$/;

test("GET /api/me/appointments needs a login", async () => {
    const response = await asGuest().get("/api/me/appointments");
    assert.equal(response.status, 401);
});

test("GET /api/me/appointments lists only the student's sessions, oldest first, with plain dates", async () => {
    const agent = await loginAs(7);
    const response = await agent.get("/api/me/appointments");

    assert.equal(response.status, 200);
    assert.deepEqual(response.body.map((row) => row.appointment_id), [1, newApptId, 4]);

    for (const row of response.body) {
        assert.equal(row.student_account_id, 7);
        assert.match(row.appointment_date, ISO_DATE);
        assert.match(row.appointment_time, TIME);
        assert.match(row.end_time, TIME);
        assert.equal(typeof row.has_review, "boolean");
    }

    const [first, , direct] = response.body;
    assert.equal(first.appointment_date, "2026-10-21");
    assert.equal(first.appointment_time, "18:00");
    assert.equal(first.end_time, "19:00");
    assert.deepEqual(first.course, { code: "CSC 648" });
    assert.equal(first.has_review, true);

    // Appointment 4 is a direct session: no listing and no course
    assert.equal(direct.listing_title, null);
    assert.equal(direct.course, null);
});

test("GET /api/me/appointments/:id returns the session date as YYYY-MM-DD", async () => {
    const agent = await loginAs(7);
    const response = await agent.get("/api/me/appointments/1");

    assert.equal(response.status, 200);
    assert.equal(response.body.appointment_date, "2026-10-21");
    assert.equal(response.body.tutor_name, "Maya Chen");
});

test("GET /api/me/appointments/:id hides another student's session", async () => {
    const agent = await loginAs(7);
    const response = await agent.get("/api/me/appointments/2");
    assert.equal(response.status, 404);
});

test("POST review refuses a session that is not Completed", async () => {
    const agent = await loginAs(7);
    const response = await agent.post("/api/reviews/appointments/4").send({ rating: 5 });
    assert.equal(response.status, 400);
});

test("POST review refuses another student's session", async () => {
    const agent = await loginAs(2);
    const response = await agent.post(`/api/reviews/appointments/${newApptId}`).send({ rating: 5 });
    assert.equal(response.status, 403);
});

test("POST review refuses a rating outside 1 to 5", async () => {
    const agent = await loginAs(7);
    const response = await agent.post(`/api/reviews/appointments/${newApptId}`).send({ rating: 6 });
    assert.equal(response.status, 400);
});

test("POST review refuses a rating that is not a JSON number, and a missing body", async () => {
    const agent = await loginAs(7);

    for (const rating of ["4", true, [5]]) {
        const response = await agent.post(`/api/reviews/appointments/${newApptId}`).send({ rating });
        assert.equal(response.status, 400, JSON.stringify(rating));
        assert.equal(response.body.error, "Rating must be between 1 and 5.");
    }

    const noBody = await agent.post(`/api/reviews/appointments/${newApptId}`);
    assert.equal(noBody.status, 400);

    const [rows] = await db.execute("SELECT 1 FROM REVIEW WHERE appointment_id = ?", [newApptId]);
    assert.equal(rows.length, 0);
});

test("GET tutor reviews refuses an ID that is not a positive whole number", async () => {
    for (const id of ["abc", "0", "-1", "1.5"]) {
        const response = await asGuest().get(`/api/reviews/tutors/${id}`);
        assert.equal(response.status, 400, id);
        assert.equal(response.body.error, "Invalid tutor account ID.");
    }

    const valid = await asGuest().get("/api/reviews/tutors/2");
    assert.equal(valid.status, 200);
    assert.ok(Array.isArray(valid.body));
});

test("POST review saves a Pending review once, and the session then shows it", async () => {
    const agent = await loginAs(7);

    const created = await agent
        .post(`/api/reviews/appointments/${newApptId}`)
        .send({ rating: 5, reviewText: "  Clear explanations.  " });

    assert.equal(created.status, 201);
    assert.equal(created.body.approval_status, "Pending");
    assert.equal(created.body.review_rating, 5);
    assert.equal(created.body.review_text, "Clear explanations.");

    const [rows] = await db.execute(
        "SELECT review_rating, approval_status FROM REVIEW WHERE appointment_id = ?",
        [newApptId]
    );
    assert.deepEqual(rows, [{ review_rating: 5, approval_status: "Pending" }]);

    const session = await agent.get(`/api/me/appointments/${newApptId}`);
    assert.equal(session.body.has_review, true);

    const again = await agent.post(`/api/reviews/appointments/${newApptId}`).send({ rating: 3 });
    assert.equal(again.status, 409);
});
