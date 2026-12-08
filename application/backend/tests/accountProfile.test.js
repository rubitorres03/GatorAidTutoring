// API tests for profile options, and registration with course and tag picks.
// Rows changed here are restored afterwards so the tests can be rerun.
//
// Run: npm test   (from application/backend)

const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const db = require("../db");
const { loginAs, asGuest } = require("./helpers");
const { runAsTransaction } = require("../repositories/runAsTransaction");
const {
    getSelectedIds,
    replaceSelections,
} = require("../repositories/courseTagSelectionRepository");

const TEST_EMAIL_PREFIX = "zz-profile-test-";
let original;

before(async () => {
    const [[account]] = await db.execute(
        "SELECT name, major, account_bio FROM ACCOUNT WHERE account_id = 7"
    );
    original = {
        ...account,
        courseIds: await getSelectedIds("studentCourses", 7),
        tagIds: await getSelectedIds("studentTags", 7),
    };
});

// Close the MySQL pool even when restoring fails, so the test run can exit
after(async () => {
    try {
        await db.execute(
            "UPDATE ACCOUNT SET name = ?, major = ?, account_bio = ? WHERE account_id = 7",
            [original.name, original.major, original.account_bio]
        );
        await runAsTransaction(async (connection) => {
            await replaceSelections(connection, "studentCourses", 7, original.courseIds);
            await replaceSelections(connection, "studentTags", 7, original.tagIds);
        });
        // Accounts made by the registration tests; their picks are deleted with them
        await db.execute("DELETE FROM ACCOUNT WHERE sfsu_email LIKE ?", [`${TEST_EMAIL_PREFIX}%`]);
    } finally {
        await db.end();
    }
});

function testEmail() {
    return `${TEST_EMAIL_PREFIX}${Date.now()}-${Math.floor(Math.random() * 1e6)}@sfsu.edu`;
}

test("GET /api/profile-options lists courses, tags and modalities for a guest", async () => {
    const response = await asGuest().get("/api/profile-options");

    assert.equal(response.status, 200);
    assert.ok(response.body.courses.some(course => course.code === "CSC 648"));
    assert.ok(response.body.tags.some(tag => tag.name === "Exam Prep"));
    assert.deepEqual(response.body.modalities, ["Online", "In Person", "Both"]);
});

test("POST /api/register without course and tag picks works as before", async () => {
    const response = await asGuest().post("/api/register").send({
        name: "Test Student",
        email: testEmail(),
        password: "Password123!",
        major: "Biology",
    });

    assert.equal(response.status, 201);
    assert.deepEqual(response.body.account.course_ids, []);
    assert.deepEqual(response.body.account.tag_ids, []);
});

test("POST /api/register saves the picked courses and tags", async () => {
    const response = await asGuest().post("/api/register").send({
        name: "Test Student",
        email: testEmail(),
        password: "Password123!",
        course_ids: [2, 3],
        tag_ids: [4],
    });

    assert.equal(response.status, 201);
    const accountId = response.body.account.account_id;
    assert.deepEqual(await getSelectedIds("studentCourses", accountId), [2, 3]);
    assert.deepEqual(await getSelectedIds("studentTags", accountId), [4]);
});

test("POST /api/register with an unknown course creates no account", async () => {
    const email = testEmail();
    const response = await asGuest().post("/api/register").send({
        name: "Test Student",
        email,
        password: "Password123!",
        course_ids: [999999],
    });

    assert.equal(response.status, 400);
    const [rows] = await db.execute("SELECT 1 FROM ACCOUNT WHERE sfsu_email = ?", [email]);
    assert.equal(rows.length, 0);
});
