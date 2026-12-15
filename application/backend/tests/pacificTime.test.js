// Unit tests for services/pacificTime.js, which gives "now" in Pacific time
// for the started and ended checks on sessions.
//
// Run: npm test   (from application/backend)

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { pacificNow } = require("../services/pacificTime");

test("winter is PST (UTC-8), including the date rolling back", () => {
    assert.deepEqual(pacificNow(new Date("2026-12-15T05:54:50Z")), {
        date: "2026-12-14",
        time: "21:54:50",
        timestamp: "2026-12-14 21:54:50",
    });
});

test("summer is PDT (UTC-7)", () => {
    assert.equal(pacificNow(new Date("2026-07-01T12:00:00Z")).timestamp, "2026-07-01 05:00:00");
});

test("the switch to daylight saving time is followed", () => {
    // 2027-03-14 02:00 PST becomes 03:00 PDT
    assert.equal(pacificNow(new Date("2027-03-14T09:59:00Z")).time, "01:59:00");
    assert.equal(pacificNow(new Date("2027-03-14T10:00:00Z")).time, "03:00:00");
});

test("midnight is 00, not 24", () => {
    assert.equal(pacificNow(new Date("2026-12-15T08:00:00Z")).timestamp, "2026-12-15 00:00:00");
});
