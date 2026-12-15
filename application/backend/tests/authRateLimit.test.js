const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const request = require("supertest");

const {
    loginLimiter,
    registrationLimiter,
} = require("../middleware/authRateLimit");

test("login rate limiter blocks excessive failed attempts", async () => {
    const app = express();

    app.post("/login", loginLimiter, (req, res) => {
        res.status(401).json({ error: "Invalid credentials." });
    });

    // first 10 failed attempts shall reach login handler
    for (let i = 0; i < 10; i++) {
        const response = await request(app).post("/login");
        assert.equal(response.status, 401);
    }

    // att 11 shall be blocked before reaching handler
    const blocked = await request(app).post("/login");

    assert.equal(blocked.status, 429);
    assert.match(blocked.body.error, /too many login attempts/i);
});

test("registration rate limiter blocks excessive registrations", async () => {
    const app = express();

    app.post("/register", registrationLimiter, (req, res) => {
        res.status(201).json({ message: "Registered." });
    });

    for (let i = 0; i < 10; i++) {
        const response = await request(app).post("/register");
        assert.equal(response.status, 201);
    }

    const blocked = await request(app).post("/register");

    assert.equal(blocked.status, 429);
    assert.match(blocked.body.error, /too many registration attempts/i);
});
