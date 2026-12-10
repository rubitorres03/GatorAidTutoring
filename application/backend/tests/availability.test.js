// API tests for a tutor's general availability (GET and PUT
// /api/me/availability) and the public tutor profile (GET /api/tutors/:id),
// which shows that availability. Account 2's general availability is
// restored afterwards so the tests can be rerun.
//
// Run: npm test   (from application/backend)

const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const db = require("../db");
const { loginAs, asGuest } = require("./helpers");

let originalRows;
let listingRows;

const SELECT_ROWS = `
    SELECT availability_id, tutor_account_id, tutor_listing_id,
           DATE_FORMAT(start_date, '%Y-%m-%d') AS start_date, start_time, end_time,
           recurrence, DATE_FORMAT(end_date, '%Y-%m-%d') AS end_date
    FROM AVAILABILITY
    WHERE tutor_account_id = 2`;

before(async () => {
    [originalRows] = await db.execute(SELECT_ROWS + " AND tutor_listing_id IS NULL");
    [listingRows] = await db.execute(SELECT_ROWS + " AND tutor_listing_id IS NOT NULL");
});

// Close the MySQL pool even when restoring fails, so the test run can exit
after(async () => {
    try {
        await db.execute(
            "DELETE FROM AVAILABILITY WHERE tutor_account_id = 2 AND tutor_listing_id IS NULL"
        );
        for (const row of originalRows) {
            await db.execute(
                `INSERT INTO AVAILABILITY
                 (availability_id, tutor_account_id, tutor_listing_id, start_date,
                  start_time, end_time, recurrence, end_date)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [row.availability_id, row.tutor_account_id, row.tutor_listing_id, row.start_date,
                 row.start_time, row.end_time, row.recurrence, row.end_date]
            );
        }
    } finally {
        await db.end();
    }
});

// Dates as MM/DD/YYYY, relative to today, so the tests keep working over time.
function usDate(daysFromToday) {
    const date = new Date();
    date.setDate(date.getDate() + daysFromToday);
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${month}/${day}/${date.getFullYear()}`;
}

const US_DATE = /^\d{2}\/\d{2}\/\d{4}$/;

test("GET /api/me/availability returns dates as MM/DD/YYYY and times as HH:MM", async () => {
    const agent = await loginAs(2);
    const response = await agent.get("/api/me/availability");

    assert.equal(response.status, 200);
    assert.equal(response.body.availability.length, originalRows.length);
    for (const slot of response.body.availability) {
        assert.match(slot.start_date, US_DATE);
        assert.match(slot.start_time, /^\d{2}:\d{2}$/);
    }
});

test("an account with no tutor profile has no availability (404)", async () => {
    const agent = await loginAs(7);

    assert.equal((await agent.get("/api/me/availability")).status, 404);
    assert.equal((await agent.put("/api/me/availability").send({ availability: [] })).status, 404);
});

test("a Pending tutor profile cannot save availability", async () => {
    const agent = await loginAs(6);
    const response = await agent.put("/api/me/availability").send({ availability: [] });

    assert.equal(response.status, 403);
});

test("PUT /api/me/availability replaces general availability only", async () => {
    const agent = await loginAs(2);
    const response = await agent.put("/api/me/availability").send({
        availability: [
            { start_date: usDate(1), start_time: "09:00", end_time: "10:00", recurrence: "Weekly", end_date: usDate(60) },
            // A one-time range ignores any end date sent with it
            { start_date: usDate(2), start_time: "13:00", end_time: "15:30", recurrence: "Once", end_date: usDate(9) },
        ],
    });

    assert.equal(response.status, 200);
    assert.equal(response.body.availability.length, 2);
    const once = response.body.availability.find(slot => slot.recurrence === "Once");
    assert.equal(once.start_date, usDate(2));
    assert.equal(once.start_time, "13:00");
    assert.equal(once.end_date, null);

    // The listings' own schedules are untouched
    const [listingRowsAfter] = await db.execute(SELECT_ROWS + " AND tutor_listing_id IS NOT NULL");
    assert.deepEqual(listingRowsAfter, listingRows);
});

test("overlapping time ranges are refused and nothing is saved", async () => {
    const agent = await loginAs(2);
    const before = (await agent.get("/api/me/availability")).body;

    // A daily range and a weekly range that meet on the weekly range's day
    const response = await agent.put("/api/me/availability").send({
        availability: [
            { start_date: usDate(1), start_time: "09:00", end_time: "11:00", recurrence: "Daily" },
            { start_date: usDate(3), start_time: "10:30", end_time: "12:00", recurrence: "Weekly" },
        ],
    });

    assert.equal(response.status, 400);
    assert.match(response.body.error, /overlap/);
    assert.deepEqual((await agent.get("/api/me/availability")).body, before);
});

test("invalid dates and times are refused", async () => {
    const agent = await loginAs(2);
    const save = (slot) => agent.put("/api/me/availability").send({ availability: [slot] });
    const base = { start_date: usDate(1), start_time: "09:00", end_time: "10:00", recurrence: "Weekly" };

    assert.equal((await save({ ...base, start_date: "02/30/2027" })).status, 400);
    assert.equal((await save({ ...base, start_date: "2027-01-05" })).status, 400);
    assert.equal((await save({ ...base, start_time: "9:00" })).status, 400);
    assert.equal((await save({ ...base, end_time: "08:00" })).status, 400);
    assert.equal((await save({ ...base, start_time: "08:45" })).status, 400);
    assert.equal((await save({ ...base, end_time: "19:15" })).status, 400);
    assert.equal((await save({ ...base, start_time: "09:10" })).status, 400);
    assert.equal((await save({ ...base, recurrence: "Monthly" })).status, 400);
    assert.equal((await save({ ...base, end_date: usDate(-30) })).status, 400);
    assert.equal((await agent.put("/api/me/availability").send({})).status, 400);
});

test("a time range may end at exactly 7:00 PM", async () => {
    const agent = await loginAs(2);
    const response = await agent.put("/api/me/availability").send({
        availability: [{ start_date: usDate(1), start_time: "18:00", end_time: "19:00", recurrence: "Once" }],
    });

    assert.equal(response.status, 200);
    assert.equal(response.body.availability[0].end_time, "19:00");
});

test("GET /api/tutors/:id shows an Approved tutor to a guest without private fields", async () => {
    const agent = await loginAs(2);
    await agent.put("/api/me/availability").send({
        availability: [
            { start_date: usDate(-10), start_time: "09:00", end_time: "10:00", recurrence: "Once" },
            { start_date: usDate(5), start_time: "09:00", end_time: "10:00", recurrence: "Once" },
        ],
    });

    const response = await asGuest().get("/api/tutors/2");

    assert.equal(response.status, 200);
    assert.equal(response.body.name, "Maya Chen");
    assert.ok(response.body.tutor_profile_bio);
    assert.ok(response.body.courses.length > 0);
    assert.ok(response.body.tags.length > 0);
    // Private fields of the account profile are not sent
    assert.equal(response.body.sfsu_email, undefined);
    assert.equal(response.body.account_bio, undefined);
    // Only availability that has not ended yet
    assert.deepEqual(response.body.availability.map(slot => slot.start_date), [usDate(5)]);
});

test("GET /api/tutors/:id hides tutors who are not Approved", async () => {
    assert.equal((await asGuest().get("/api/tutors/6")).status, 404);   // Pending
    assert.equal((await asGuest().get("/api/tutors/7")).status, 404);   // no tutor profile
    assert.equal((await asGuest().get("/api/tutors/abc")).status, 404);
});
