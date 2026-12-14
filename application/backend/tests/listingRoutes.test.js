// API tests for listing search. They run against the database in .env,
// which must be the test database, loaded with db/schema.sql and
// db/mockdata.sql. Listing ids below are the ones in mockdata.sql.
//
// Run: npm test   (from application/backend)

const { test, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../server");
const db = require("../db");

// Close the MySQL pool so the test run can exit
after(() => db.end());

// GET /api/listings with the given query; returns the listing ids
async function searchIds(query) {
    const response = await request(app).get("/api/listings").query(query);
    assert.equal(response.status, 200);
    assert.equal(response.body.count, response.body.results.length);
    return response.body.results.map((listing) => listing.id);
}

test("GET /api/listings returns all public listings without filters", async () => {
    const ids = await searchIds({});

    assert.deepEqual(ids, [1, 2, 3, 4, 5, 6, 7]);
});

test("GET /api/listings hides pending, rejected, and removed listings", async () => {
    const ids = await searchIds({});

    assert.ok(!ids.includes(8), "listing 8 is Pending");
    assert.ok(!ids.includes(9), "listing 9 is Rejected");
    assert.ok(!ids.includes(10), "listing 10 was Removed by its tutor");
});

test("GET /api/listings searches course codes", async () => {
    assert.deepEqual(await searchIds({ search: "CSC" }), [1]);
});

test("GET /api/listings searches descriptions", async () => {
    assert.deepEqual(await searchIds({ search: "derivatives" }), [3]);
});

test("GET /api/listings searches tag names", async () => {
    // Listing 3 has the "Exam Prep" tag but not the words in its text
    assert.deepEqual(await searchIds({ search: "Exam Prep" }), [3]);
});

test("GET /api/listings searches tutor names", async () => {
    assert.deepEqual(await searchIds({ search: "Maya" }), [1, 2]);
});

test("GET /api/listings filters by exact course", async () => {
    assert.deepEqual(await searchIds({ course: "MATH 226" }), [3]);
});

test("GET /api/listings filters by department", async () => {
    assert.deepEqual(await searchIds({ department: "Mathematics" }), [3]);
});

test("GET /api/listings combines search and department", async () => {
    assert.deepEqual(await searchIds({ search: "calculus", department: "Computer Science" }), []);
});

test("GET /api/listings modality filter includes listings offered both ways", async () => {
    // Online-only listings plus the "Both" ones (1, 5)
    assert.deepEqual(await searchIds({ modality: "Online" }), [1, 2, 4, 5, 7]);
});

test("GET /api/listings availability uses only the listing's own schedule", async () => {
    // These listings never offer a Wednesday (their dates fall on other
    // weekdays), even though tutor 2 is generally free on Wednesdays.
    // Checked this way so the test does not depend on today's date.
    const ids = await searchIds({ availability: "Wednesday" });

    for (const id of [2, 3, 4, 7]) {
        assert.ok(!ids.includes(id), `listing ${id} has no Wednesday dates`);
    }
});

test("GET /api/listings matches any department in a list", async () => {
    assert.deepEqual(await searchIds({ department: "Mathematics,Physics" }), [3, 6]);
});

test("GET /api/listings matches any modality in a list", async () => {
    // Every public listing is Online, In Person or Both
    assert.deepEqual(
        await searchIds({ modality: "Online,In Person" }),
        [1, 2, 3, 4, 5, 6, 7]
    );
    // Only "Both" matches just the listings offered both ways
    assert.deepEqual(await searchIds({ modality: "Both" }), [1, 5]);
});

test("GET /api/listings matches any day in a list, and shows those days", async () => {
    const response = await request(app)
        .get("/api/listings")
        .query({ availability: "Wednesday,Saturday" });

    assert.equal(response.status, 200);
    const ids = response.body.results.map((listing) => listing.id);

    // Listing 7 repeats every other Saturday with no end date
    assert.ok(ids.includes(7), "listing 7 has Saturdays");

    // A listing only matches through one of its own shown days
    for (const listing of response.body.results) {
        assert.ok(
            listing.available_days.includes("Wednesday") || listing.available_days.includes("Saturday"),
            `listing ${listing.id} shows ${listing.available_days}`
        );
    }
});

test("GET /api/listings results carry department, modality and available days", async () => {
    const response = await request(app).get("/api/listings");
    const byId = Object.fromEntries(response.body.results.map((listing) => [listing.id, listing]));

    assert.equal(byId[3].department, "Mathematics");
    assert.equal(byId[3].modality, "In Person");
    // Topic-only listing: no course, so no department
    assert.equal(byId[2].department, null);
    // Every other Saturday with no end date
    assert.ok(byId[7].available_days.includes("Saturday"));
    // A single date, still ahead, on a Sunday
    assert.deepEqual(byId[2].available_days, ["Sunday"]);
});

test("GET /api/listings rejects an unknown day inside a list", async () => {
    const response = await request(app).get("/api/listings").query({ availability: "Monday,Funday" });

    assert.equal(response.status, 400);
    assert.equal(response.body.error, "Invalid search filter value.");
});

test("GET /api/listings rejects an unknown availability day", async () => {
    const response = await request(app).get("/api/listings").query({ availability: "Funday" });

    assert.equal(response.status, 400);
    assert.equal(response.body.error, "Invalid search filter value.");
});

test("GET /api/listings rejects repeated search parameters", async () => {
    const response = await request(app)
        .get("/api/listings?search=CSC&search=MATH");

    assert.equal(response.status, 400);
    assert.equal(response.body.error, "Search filters must be strings.");
});

test("GET /api/listings accepts search text of 40 characters, not counting outer spaces", async () => {
    const exact = await request(app).get("/api/listings").query({ search: "a".repeat(40) });
    assert.equal(exact.status, 200);

    const padded = await request(app).get("/api/listings").query({ search: `  ${"a".repeat(40)}  ` });
    assert.equal(padded.status, 200);
});

test("GET /api/listings rejects search text over 40 characters", async () => {
    const response = await request(app).get("/api/listings").query({ search: "a".repeat(41) });

    assert.equal(response.status, 400);
    assert.equal(response.body.error, "Search text must be 40 characters or fewer.");
});

test("GET /api/listings rejects unsupported parameters", async () => {
    const response = await request(app)
        .get("/api/listings?search[]=CSC");

    assert.equal(response.status, 400);
    assert.deepEqual(response.body.invalidParams, ["search[]"]);
});

test("GET /api/listings/:id hides listings that are not public", async () => {
    const removed = await request(app).get("/api/listings/10");
    assert.equal(removed.status, 404);

    const approved = await request(app).get("/api/listings/1");
    assert.equal(approved.status, 200);
    assert.equal(approved.body.title, "CSC 648 Team Project Help");
});

test("GET /api/listings/:id carries department, modality and available days", async () => {
    const response = await request(app).get("/api/listings/3");

    assert.equal(response.status, 200);
    assert.equal(response.body.department, "Mathematics");
    assert.equal(response.body.modality, "In Person");
    assert.ok(Array.isArray(response.body.available_days));

    // Every other Saturday with no end date
    const saturdays = await request(app).get("/api/listings/7");
    assert.ok(saturdays.body.available_days.includes("Saturday"));

    // Topic-only listing: no course, so no department
    const topicOnly = await request(app).get("/api/listings/2");
    assert.equal(topicOnly.body.department, null);
});

test("GET /api/listings/:id names the tutor's account", async () => {
    const response = await request(app).get("/api/listings/6");

    assert.equal(response.status, 200);
    assert.equal(response.body.tutorId, 13);
});

test("Unknown endpoints return HTTP 404", async () => {
    const response = await request(app).get("/api/nonexistent");

    assert.equal(response.status, 404);
    assert.equal(response.body.error, "Endpoint not found.");
});
