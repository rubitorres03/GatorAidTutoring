// API tests for tutor search. They run against the database in .env, which
// must be the test database, loaded with db/schema.sql and db/mockdata.sql.
// Account IDs below are the ones in mockdata.sql.
//
// Run: npm test   (from application/backend)

const { test, after } = require("node:test");
const assert = require("node:assert/strict");
const { asGuest } = require("./helpers");
const db = require("../db");

// Close the MySQL pool so the test run can exit
after(() => db.end());

// GET /api/tutors as a guest (a visitor with no account); returns the body
async function searchTutors(query) {
    const response = await asGuest().get("/api/tutors").query(query);
    assert.equal(response.status, 200);
    assert.equal(response.body.count, response.body.results.length);
    return response.body;
}

async function searchIds(query) {
    const body = await searchTutors(query);
    return body.results.map((tutor) => tutor.account_id);
}

test("GET /api/tutors returns every public tutor profile", async () => {
    // 6 is Pending; 1 and the student-only accounts have no tutor profile
    assert.deepEqual(await searchIds({}), [2, 3, 4, 5, 13, 14]);
});

test("GET /api/tutors returns only public fields", async () => {
    const body = await searchTutors({ search: "Maya" });
    const tutor = body.results[0];

    assert.deepEqual(Object.keys(tutor).sort(), [
        "account_id",
        "available_days",
        "major",
        "name",
        "profile_thumbnail_url",
        "session_modality",
        "tutor_profile_bio",
    ]);
    assert.equal(tutor.name, "Maya Chen");
});

test("GET /api/tutors searches names", async () => {
    assert.deepEqual(await searchIds({ search: "Maya" }), [2]);
});

test("GET /api/tutors searches tutor profile course codes", async () => {
    assert.deepEqual(await searchIds({ search: "MATH 226" }), [3]);
});

test("GET /api/tutors searches tutor profile tag names", async () => {
    assert.deepEqual(await searchIds({ search: "Interview Prep" }), [2]);
});

test("GET /api/tutors filters by exact course and hides pending tutor profiles", async () => {
    // Account 6 also lists PHYS 220, but its tutor profile is Pending
    assert.deepEqual(await searchIds({ course: "PHYS 220" }), [13]);
});

test("GET /api/tutors matches any department in a list", async () => {
    // Department comes from the courses on the tutor profile; account 5 has
    // none, so it is not an English tutor here even with an English major
    assert.deepEqual(await searchIds({ department: "Physics,English" }), [13, 14]);
});

test("GET /api/tutors modality filter includes tutors offering both ways", async () => {
    assert.deepEqual(await searchIds({ modality: "Online" }), [2, 4, 5, 13, 14]);
    assert.deepEqual(await searchIds({ modality: "In Person" }), [2, 3, 5, 13]);
});

test("GET /api/tutors filters by general availability day", async () => {
    // Checked this way so the test does not depend on today's date
    const body = await searchTutors({ availability: "Friday,Saturday" });
    const ids = body.results.map((tutor) => tutor.account_id);

    // Account 4 is free every Friday with no end date
    assert.ok(ids.includes(4), "tutor 4 has Fridays");
    // Account 3 is only free on Tuesdays
    assert.ok(!ids.includes(3), "tutor 3 has no Friday or Saturday");

    // A tutor only matches through one of its own shown days
    for (const tutor of body.results) {
        assert.ok(
            tutor.available_days.includes("Friday") || tutor.available_days.includes("Saturday"),
            `tutor ${tutor.account_id} shows ${tutor.available_days}`
        );
    }
});

test("GET /api/tutors rejects an unknown day", async () => {
    const response = await asGuest().get("/api/tutors").query({ availability: "Friday,Funday" });

    assert.equal(response.status, 400);
    assert.equal(response.body.error, "Invalid search filter value.");
});

test("GET /api/tutors rejects unsupported and repeated parameters", async () => {
    const unsupported = await asGuest().get("/api/tutors?category=Math");
    assert.equal(unsupported.status, 400);
    assert.deepEqual(unsupported.body.invalidParams, ["category"]);

    const repeated = await asGuest().get("/api/tutors?search=Maya&search=Daniel");
    assert.equal(repeated.status, 400);
    assert.equal(repeated.body.error, "Search filters must be strings.");
});

test("GET /api/tutors accepts search text of 40 characters, not counting outer spaces", async () => {
    const exact = await asGuest().get("/api/tutors").query({ search: "a".repeat(40) });
    assert.equal(exact.status, 200);

    const padded = await asGuest().get("/api/tutors").query({ search: `  ${"a".repeat(40)}  ` });
    assert.equal(padded.status, 200);
});

test("GET /api/tutors rejects search text over 40 characters", async () => {
    const response = await asGuest().get("/api/tutors").query({ search: "a".repeat(41) });

    assert.equal(response.status, 400);
    assert.equal(response.body.error, "Search text must be 40 characters or fewer.");
});

test("GET /api/tutors treats % and _ in search text as plain characters", async () => {
    // In SQL LIKE these would match any text; no tutor profile contains them
    assert.deepEqual(await searchIds({ search: "%" }), []);
    assert.deepEqual(await searchIds({ search: "_" }), []);
    assert.deepEqual(await searchIds({ search: "M_ya" }), []);
});
