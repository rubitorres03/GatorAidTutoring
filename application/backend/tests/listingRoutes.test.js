// API tests for listing search. They run against the database in .env,
// loaded with db/schema.sql and db/mockdata.sql. Listing ids below are the
// ones in mockdata.sql.
//
// Run: node --test   (from application/backend)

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

    assert.deepEqual(ids, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 14, 15, 16, 17]);
});

test("GET /api/listings hides pending, rejected, and removed listings", async () => {
    const ids = await searchIds({});

    assert.ok(!ids.includes(11), "listing 11 is Pending");
    assert.ok(!ids.includes(12), "listing 12 is Rejected");
    assert.ok(!ids.includes(13), "listing 13 was Removed by its tutor");
});

test("GET /api/listings searches course codes", async () => {
    assert.deepEqual(await searchIds({ search: "CSC" }), [1, 2, 3]);
});

test("GET /api/listings searches descriptions", async () => {
    assert.deepEqual(await searchIds({ search: "derivatives" }), [5]);
});

test("GET /api/listings searches tag names", async () => {
    // Only listing 2 has "Exam Prep" in its title; 6 and 9 have the tag
    assert.deepEqual(await searchIds({ search: "Exam Prep" }), [2, 6, 9]);
});

test("GET /api/listings searches tutor names", async () => {
    assert.deepEqual(await searchIds({ search: "Maya" }), [1, 2, 3, 4]);
});

test("GET /api/listings filters by exact course", async () => {
    assert.deepEqual(await searchIds({ course: "CSC 220" }), [2]);
});

test("GET /api/listings filters by department", async () => {
    assert.deepEqual(await searchIds({ department: "Mathematics" }), [5, 6, 7]);
});

test("GET /api/listings combines search and department", async () => {
    assert.deepEqual(await searchIds({ search: "calculus", department: "Computer Science" }), []);
});

test("GET /api/listings modality filter includes listings offered both ways", async () => {
    // Online-only listings plus the "Both" ones (1, 10, 16)
    assert.deepEqual(await searchIds({ modality: "Online" }), [1, 2, 4, 8, 9, 10, 15, 16, 17]);
});

test("GET /api/listings availability uses only the listing's own schedule", async () => {
    // These listings never offer a Wednesday (their dates fall on other
    // weekdays), even though tutor 2 is generally free on Wednesdays.
    // Checked this way so the test does not depend on today's date.
    const ids = await searchIds({ availability: "Wednesday" });

    for (const id of [2, 3, 4, 5, 6, 7, 8, 9, 15, 16, 17]) {
        assert.ok(!ids.includes(id), `listing ${id} has no Wednesday dates`);
    }
});

test("GET /api/listings matches any department in a list", async () => {
    assert.deepEqual(await searchIds({ department: "Mathematics,Physics" }), [5, 6, 7, 14, 15]);
});

test("GET /api/listings matches any modality in a list", async () => {
    // Every public listing is Online, In Person or Both
    assert.deepEqual(
        await searchIds({ modality: "Online,In Person" }),
        [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 14, 15, 16, 17]
    );
    // Only "Both" matches just the listings offered both ways
    assert.deepEqual(await searchIds({ modality: "Both" }), [1, 10, 16]);
});

test("GET /api/listings matches any day in a list, and shows those days", async () => {
    const response = await request(app)
        .get("/api/listings")
        .query({ availability: "Wednesday,Saturday" });

    assert.equal(response.status, 200);
    const ids = response.body.results.map((listing) => listing.id);

    // Listing 17 repeats every other Saturday with no end date
    assert.ok(ids.includes(17), "listing 17 has Saturdays");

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

    assert.equal(byId[5].department, "Mathematics");
    assert.equal(byId[5].modality, "In Person");
    // Topic-only listing: no course, so no department
    assert.equal(byId[4].department, null);
    // Every other Saturday with no end date
    assert.ok(byId[17].available_days.includes("Saturday"));
    // A single date that has passed
    assert.deepEqual(byId[4].available_days, []);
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

test("GET /api/listings rejects unsupported parameters", async () => {
    const response = await request(app)
        .get("/api/listings?search[]=CSC");

    assert.equal(response.status, 400);
    assert.deepEqual(response.body.invalidParams, ["search[]"]);
});

test("GET /api/listings/:id hides listings that are not public", async () => {
    const removed = await request(app).get("/api/listings/13");
    assert.equal(removed.status, 404);

    const approved = await request(app).get("/api/listings/2");
    assert.equal(approved.status, 200);
    assert.equal(approved.body.title, "Data Structures Exam Prep");
});

test("GET /api/listings/:id names the tutor's account", async () => {
    const response = await request(app).get("/api/listings/14");

    assert.equal(response.status, 200);
    assert.equal(response.body.tutorId, 13);
});

test("Unknown endpoints return HTTP 404", async () => {
    const response = await request(app).get("/api/nonexistent");

    assert.equal(response.status, 404);
    assert.equal(response.body.error, "Endpoint not found.");
});
