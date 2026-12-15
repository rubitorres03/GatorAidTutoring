// API tests for how the error handler answers a request body that is not
// valid JSON.
//
// Run: npm test   (from application/backend)

const { test, after } = require("node:test");
const assert = require("node:assert/strict");
const db = require("../db");
const { asGuest } = require("./helpers");

// Close the MySQL pool so the test run can exit
after(() => db.end());

test("A body that is not valid JSON answers 400 with a plain message", async () => {
    const response = await asGuest()
        .post("/api/auth/login")
        .set("Content-Type", "application/json")
        .send("{not json");

    assert.equal(response.status, 400);
    assert.equal(response.body.error, "Request body must be valid JSON.");
});
