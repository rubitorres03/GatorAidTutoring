// Tests for a tutor declining a student (POST
// /api/me/tutor-appointments/:id/decline) and cancelling a whole session
// (POST /api/me/tutor-appointments/:id/cancel-session), plus unit tests for
// the date stepping in services/sessionSchedule.js.
//
// The API tests use account 2 (Maya Chen), whose mock data includes:
//   listing 1: AVAILABILITY row 8, Weekly 18:00-19:00, 2026-12-23 to
//              2027-01-27, with appointments 14, 15 and 16 Requested on
//              2026-12-23
//   listing 2: AVAILABILITY row 9, Once, 2026-12-20 10:00-11:00
//   appointment 4: a Confirmed direct session (no listing)
//   appointment 1: Completed
// Before every test those rows are set to their mockdata.sql values, since a
// database used for manual testing may have changed them. Afterwards account
// 2's listing schedule and appointment statuses are put back as they were
// before the run, and added appointments are deleted, so the tests can be
// rerun.
//
// Run: npm test   (from application/backend)

const { test, before, beforeEach, afterEach, after } = require("node:test");
const assert = require("node:assert/strict");
const db = require("../db");
const { loginAs, asGuest } = require("./helpers");
const { planDateRemoval, lastOccurrence, occursOn } = require("../services/sessionSchedule");

const SELECT_LISTING_SCHEDULE = `
    SELECT availability_id, tutor_account_id, tutor_listing_id,
           DATE_FORMAT(start_date, '%Y-%m-%d') AS start_date,
           TIME_FORMAT(start_time, '%H:%i') AS start_time,
           TIME_FORMAT(end_time, '%H:%i') AS end_time,
           recurrence,
           DATE_FORMAT(end_date, '%Y-%m-%d') AS end_date
    FROM AVAILABILITY
    WHERE tutor_account_id = 2 AND tutor_listing_id IS NOT NULL
    ORDER BY start_date, availability_id`;

let originalSchedule;
let originalStatuses;
let addedApptIds = [];

before(async () => {
    [originalSchedule] = await db.execute(SELECT_LISTING_SCHEDULE);
    [originalStatuses] = await db.execute(
        "SELECT appointment_id, appointment_status FROM APPOINTMENT WHERE tutor_account_id = 2"
    );
});

async function restore() {
    for (const id of addedApptIds) {
        await db.execute("DELETE FROM APPOINTMENT WHERE appointment_id = ?", [id]);
    }
    addedApptIds = [];

    for (const row of originalStatuses) {
        await db.execute(
            "UPDATE APPOINTMENT SET appointment_status = ? WHERE appointment_id = ?",
            [row.appointment_status, row.appointment_id]
        );
    }

    await db.execute(
        "DELETE FROM AVAILABILITY WHERE tutor_account_id = 2 AND tutor_listing_id IS NOT NULL"
    );
    for (const row of originalSchedule) {
        await db.execute(
            `INSERT INTO AVAILABILITY
             (availability_id, tutor_account_id, tutor_listing_id, start_date,
              start_time, end_time, recurrence, end_date)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [row.availability_id, row.tutor_account_id, row.tutor_listing_id, row.start_date,
             row.start_time, row.end_time, row.recurrence, row.end_date]
        );
    }
}

// The mockdata.sql values of the rows these tests rely on
async function setMockState() {
    const statuses = { 1: "Completed", 4: "Confirmed", 6: "Cancelled", 14: "Requested", 15: "Requested", 16: "Requested" };
    for (const [id, status] of Object.entries(statuses)) {
        await db.execute(
            "UPDATE APPOINTMENT SET appointment_status = ? WHERE appointment_id = ?",
            [status, Number(id)]
        );
    }

    await db.execute(
        "DELETE FROM AVAILABILITY WHERE tutor_account_id = 2 AND tutor_listing_id IN (1, 2)"
    );
    await db.execute(
        `INSERT INTO AVAILABILITY
         (availability_id, tutor_account_id, tutor_listing_id, start_date,
          start_time, end_time, recurrence, end_date)
         VALUES (8, 2, 1, '2026-12-23', '18:00', '19:00', 'Weekly', '2027-01-27'),
                (9, 2, 2, '2026-12-20', '10:00', '11:00', 'Once', NULL)`
    );
}

beforeEach(setMockState);
afterEach(restore);

// Close the MySQL pool even when restoring fails, so the test run can exit
after(async () => {
    await db.end();
});

// Adds a Requested appointment from account 7 to one of account 2's
// listing sessions and returns its id.
async function addRequest(listingId, date, time) {
    const [result] = await db.execute(
        `INSERT INTO APPOINTMENT
         (student_account_id, tutor_account_id, tutor_listing_id, appointment_date,
          appointment_time, session_length, appointment_status)
         VALUES (7, 2, ?, ?, ?, 60, 'Requested')`,
        [listingId, date, time]
    );
    addedApptIds.push(result.insertId);
    return result.insertId;
}

async function statusOf(apptId) {
    const [rows] = await db.execute(
        "SELECT appointment_status FROM APPOINTMENT WHERE appointment_id = ?",
        [apptId]
    );
    return rows[0]?.appointment_status;
}

async function listingSchedule(listingId) {
    const [rows] = await db.execute(SELECT_LISTING_SCHEDULE);
    return rows
        .filter((row) => row.tutor_listing_id === listingId)
        .map(({ start_date, end_date, start_time, end_time, recurrence }) =>
            ({ start_date, end_date, start_time, end_time, recurrence }));
}

// ---------------------------------------------------------------------
// Date stepping (no database)
// ---------------------------------------------------------------------

const weekly = {
    start_date: "2026-12-23", recurrence: "Weekly", end_date: "2027-01-27",
};

test("planDateRemoval deletes a one-time row", () => {
    const row = { start_date: "2026-12-20", recurrence: "Once", end_date: null };
    assert.deepEqual(planDateRemoval(row, "2026-12-20"), { action: "delete" });
});

test("planDateRemoval moves the start date to the next date of the pattern", () => {
    assert.deepEqual(planDateRemoval(weekly, "2026-12-23"), { action: "update", start_date: "2026-12-30" });

    const biweekly = { start_date: "2026-12-22", recurrence: "Biweekly", end_date: null };
    assert.deepEqual(planDateRemoval(biweekly, "2026-12-22"), { action: "update", start_date: "2027-01-05" });

    const daily = { start_date: "2026-12-31", recurrence: "Daily", end_date: "2027-01-03" };
    assert.deepEqual(planDateRemoval(daily, "2026-12-31"), { action: "update", start_date: "2027-01-01" });
});

test("planDateRemoval moves the end date to the day before the last date", () => {
    assert.deepEqual(planDateRemoval(weekly, "2027-01-27"), { action: "update", end_date: "2027-01-26" });

    // The end date is a Friday, so the last Wednesday is two days before it
    const offPattern = { ...weekly, end_date: "2027-01-29" };
    assert.equal(lastOccurrence(offPattern), "2027-01-27");
    assert.deepEqual(planDateRemoval(offPattern, "2027-01-27"), { action: "update", end_date: "2027-01-26" });
});

test("planDateRemoval splits a row around a date in the middle", () => {
    assert.deepEqual(planDateRemoval(weekly, "2027-01-06"), {
        action: "split",
        end_date: "2027-01-05",
        next: { start_date: "2027-01-13", end_date: "2027-01-27" },
    });

    const biweekly = { start_date: "2026-12-22", recurrence: "Biweekly", end_date: null };
    assert.deepEqual(planDateRemoval(biweekly, "2027-01-05"), {
        action: "split",
        end_date: "2027-01-04",
        next: { start_date: "2027-01-19", end_date: null },
    });
});

test("planDateRemoval deletes a repeating row whose only date is removed", () => {
    const single = { start_date: "2026-12-23", recurrence: "Weekly", end_date: "2026-12-28" };
    assert.deepEqual(planDateRemoval(single, "2026-12-23"), { action: "delete" });
});

test("a split row produces every original date except the removed one", () => {
    const plan = planDateRemoval(weekly, "2027-01-06");
    const first = { ...weekly, end_date: plan.end_date };
    const second = { ...weekly, ...plan.next };

    const dates = ["2026-12-23", "2026-12-30", "2027-01-06", "2027-01-13", "2027-01-20", "2027-01-27"];
    const produced = dates.filter((date) => occursOn(first, date) || occursOn(second, date));

    assert.deepEqual(produced, ["2026-12-23", "2026-12-30", "2027-01-13", "2027-01-20", "2027-01-27"]);
});

// ---------------------------------------------------------------------
// POST /api/me/tutor-appointments/:id/decline
// ---------------------------------------------------------------------

test("a tutor can decline a confirmed student, which reopens the spot", async () => {
    const agent = await loginAs(2);

    assert.equal((await agent.post("/api/me/tutor-appointments/14/confirm")).status, 200);

    const response = await agent.post("/api/me/tutor-appointments/14/decline");
    assert.equal(response.status, 200);
    assert.equal(response.body.appointment_status, "Cancelled");
    assert.equal(await statusOf(14), "Cancelled");

    // Another student in the queue can now be accepted
    assert.equal((await agent.post("/api/me/tutor-appointments/15/confirm")).status, 200);
    assert.equal(await statusOf(15), "Confirmed");
});

test("a tutor cannot decline a cancelled or completed appointment", async () => {
    const agent = await loginAs(2);

    const cancelled = await agent.post("/api/me/tutor-appointments/6/decline");
    assert.equal(cancelled.status, 409);

    const completed = await agent.post("/api/me/tutor-appointments/1/decline");
    assert.equal(completed.status, 409);
    assert.equal(await statusOf(1), "Completed");
});

test("confirm still only accepts a requested appointment", async () => {
    const agent = await loginAs(2);
    const response = await agent.post("/api/me/tutor-appointments/4/confirm");

    assert.equal(response.status, 409);
    assert.equal(response.body.error, "Only requested appointments can be confirmed.");
});

// ---------------------------------------------------------------------
// POST /api/me/tutor-appointments/:id/cancel-session
// ---------------------------------------------------------------------

test("cancel-session needs a login", async () => {
    const response = await asGuest().post("/api/me/tutor-appointments/14/cancel-session");
    assert.equal(response.status, 401);
});

test("cancelling the first date of a session with no confirmed student", async () => {
    const agent = await loginAs(2);
    const response = await agent.post("/api/me/tutor-appointments/15/cancel-session");

    assert.equal(response.status, 200);
    assert.equal(response.body.appointment_status, "Cancelled");
    assert.equal(response.body.cancelled_appointments, 3);

    // Every appointment in the session is Cancelled and still stored
    for (const id of [14, 15, 16]) {
        assert.equal(await statusOf(id), "Cancelled");
    }

    assert.deepEqual(await listingSchedule(1), [
        { start_date: "2026-12-30", end_date: "2027-01-27", start_time: "18:00", end_time: "19:00", recurrence: "Weekly" },
    ]);
});

test("cancelling a session with a confirmed student", async () => {
    const agent = await loginAs(2);
    assert.equal((await agent.post("/api/me/tutor-appointments/14/confirm")).status, 200);

    // Cancel through a queued appointment; the confirmed one is cancelled too
    const response = await agent.post("/api/me/tutor-appointments/16/cancel-session");

    assert.equal(response.status, 200);
    assert.equal(await statusOf(14), "Cancelled");
    assert.equal(await statusOf(16), "Cancelled");
});

test("cancelling a date in the middle splits the schedule row", async () => {
    const apptId = await addRequest(1, "2027-01-06", "18:00:00");
    const agent = await loginAs(2);
    const response = await agent.post(`/api/me/tutor-appointments/${apptId}/cancel-session`);

    assert.equal(response.status, 200);
    assert.equal(await statusOf(apptId), "Cancelled");
    assert.deepEqual(await listingSchedule(1), [
        { start_date: "2026-12-23", end_date: "2027-01-05", start_time: "18:00", end_time: "19:00", recurrence: "Weekly" },
        { start_date: "2027-01-13", end_date: "2027-01-27", start_time: "18:00", end_time: "19:00", recurrence: "Weekly" },
    ]);

    // The other sessions of the listing are untouched
    assert.equal(await statusOf(14), "Requested");
});

test("cancelling the last date moves the end date back", async () => {
    const apptId = await addRequest(1, "2027-01-27", "18:00:00");
    const agent = await loginAs(2);
    const response = await agent.post(`/api/me/tutor-appointments/${apptId}/cancel-session`);

    assert.equal(response.status, 200);
    assert.deepEqual(await listingSchedule(1), [
        { start_date: "2026-12-23", end_date: "2027-01-26", start_time: "18:00", end_time: "19:00", recurrence: "Weekly" },
    ]);
});

test("cancelling a one-time session deletes its schedule row", async () => {
    const apptId = await addRequest(2, "2026-12-20", "10:00:00");
    const agent = await loginAs(2);
    const response = await agent.post(`/api/me/tutor-appointments/${apptId}/cancel-session`);

    assert.equal(response.status, 200);
    assert.deepEqual(await listingSchedule(2), []);
    assert.equal(await statusOf(apptId), "Cancelled");
});

test("cancelling a direct session cancels only its appointment", async () => {
    const before = await listingSchedule(1);
    const agent = await loginAs(2);
    const response = await agent.post("/api/me/tutor-appointments/4/cancel-session");

    assert.equal(response.status, 200);
    assert.equal(response.body.cancelled_appointments, 1);
    assert.equal(await statusOf(4), "Cancelled");
    assert.deepEqual(await listingSchedule(1), before);
});

test("cancel-session refuses a session with no requested or confirmed appointment", async () => {
    const agent = await loginAs(2);

    const completed = await agent.post("/api/me/tutor-appointments/1/cancel-session");
    assert.equal(completed.status, 409);

    const cancelled = await agent.post("/api/me/tutor-appointments/6/cancel-session");
    assert.equal(cancelled.status, 409);
});

test("cancel-session refuses another tutor's appointment and an invalid ID", async () => {
    const agent = await loginAs(2);

    // Appointment 9 belongs to account 3's listing
    const otherTutor = await agent.post("/api/me/tutor-appointments/9/cancel-session");
    assert.equal(otherTutor.status, 404);
    assert.equal(await statusOf(9), "Confirmed");

    const invalid = await agent.post("/api/me/tutor-appointments/abc/cancel-session");
    assert.equal(invalid.status, 400);
});
