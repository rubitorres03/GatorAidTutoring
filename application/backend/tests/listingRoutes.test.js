
const { test } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../server");

test("GET /api/listings returns all listings without filters", async () => {
    const response = await request(app).get("/api/listings");

    assert.equal(response.status, 200);
    assert.ok(Array.isArray(response.body.results));
    assert.equal(response.body.count, response.body.results.length);
    assert.ok(response.body.count > 0);
});


test("GET /api/listings filters by title", async () => {
    const response = await request(app)
        .get("/api/listings")
        .query({ search: "CSC" });

    assert.equal(response.status, 200);
    assert.equal(response.body.count, 2);
    assert.deepEqual(
        response.body.results.map((listing) => listing.id),
        [1, 3]
    );
});

test("GET /api/listings searches descriptions", async () => {
    const response = await request(app)
        .get("/api/listings")
        .query({ search: "derivatives" });

    assert.equal(response.status, 200);
    assert.equal(response.body.count, 1);
    assert.equal(response.body.results[0].id, 2);
});

test("GET /api/listings combines search and category", async () => {
    const response = await request(app)
        .get("/api/listings")
        .query({
            search: "calculus",
            category: "Computer Science"
        });

    assert.equal(response.status, 200);
    assert.equal(response.body.count, 0);
    assert.deepEqual(response.body.results, []);
});

test("GET /api/listings rejects repeated search parameters", async () => {
    const response = await request(app)
        .get("/api/listings?search=CSC&search=MATH");

    assert.equal(response.status, 400);
    assert.equal(
        response.body.error,
        "Search and category must be strings."
    );
});

test("GET /api/listings rejects unsupported parameters", async () => {
    const response = await request(app)
        .get("/api/listings?search[]=CSC");

    assert.equal(response.status, 400);
    assert.deepEqual(response.body.invalidParams, ["search[]"]);
});

test("Unknown endpoints return HTTP 404", async () => {
    const response = await request(app).get("/api/nonexistent");

    assert.equal(response.status, 404);
    assert.equal(response.body.error, "Endpoint not found.");
});
