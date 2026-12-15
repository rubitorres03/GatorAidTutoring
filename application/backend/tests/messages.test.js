// API tests for the checks on sending a message (POST /api/messages) and
// replying to one (POST /api/messages/:messageId/reply). Every request here
// is refused, so no MESSAGE row is written; each test checks that.
// Account IDs are the ones in mockdata.sql: 2 is an Approved tutor, 7 is a
// student with no tutor profile.
//
// Run: npm test   (from application/backend)

const { test, after } = require("node:test");
const assert = require("node:assert/strict");
const db = require("../db");
const { loginAs } = require("./helpers");

// Close the MySQL pool so the test run can exit
after(() => db.end());

async function countMessages() {
    const [[row]] = await db.execute("SELECT COUNT(*) AS total FROM MESSAGE");
    return row.total;
}

test("POST /api/messages refuses a message to yourself", async () => {
    const before = await countMessages();
    const agent = await loginAs(2);

    const response = await agent.post("/api/messages").send({
        tutor_account_id: 2,
        message_text: "Hello",
    });

    assert.equal(response.status, 400);
    assert.equal(response.body.error, "You cannot send a message to yourself.");
    assert.equal(await countMessages(), before);
});

test("POST /api/messages refuses a listing ID that is not a positive whole number", async () => {
    const before = await countMessages();
    const agent = await loginAs(7);

    for (const tutor_listing_id of ["abc", 0, -1, 1.5]) {
        const response = await agent.post("/api/messages").send({
            tutor_account_id: 2,
            tutor_listing_id,
            message_text: "Hello",
        });

        assert.equal(response.status, 400, JSON.stringify(tutor_listing_id));
        assert.equal(response.body.error, "Invalid listing ID.");
    }

    assert.equal(await countMessages(), before);
});

test("POST /api/messages and reply answer 400, not 500, when there is no body", async () => {
    const before = await countMessages();

    const student = await loginAs(7);
    const message = await student.post("/api/messages");
    assert.equal(message.status, 400);

    const tutor = await loginAs(2);
    const reply = await tutor.post("/api/messages/1/reply");
    assert.equal(reply.status, 400);

    assert.equal(await countMessages(), before);
});
