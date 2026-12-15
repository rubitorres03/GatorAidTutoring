// API tests for profile options, registration with course and tag picks,
// and editing the account profile (the student side of an account).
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
        terms_accepted: true,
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
        major: "Biology",
        course_ids: [2, 3],
        tag_ids: [4],
        terms_accepted: true,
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
        major: "Biology",
        course_ids: [999999],
        terms_accepted: true,
    });

    assert.equal(response.status, 400);
    const [rows] = await db.execute("SELECT 1 FROM ACCOUNT WHERE sfsu_email = ?", [email]);
    assert.equal(rows.length, 0);
});

test("POST /api/register without accepting the terms creates no account", async () => {
    for (const terms_accepted of [undefined, false, "true"]) {
        const email = testEmail();
        const response = await asGuest().post("/api/register").send({
            name: "Test Student",
            email,
            password: "Password123!",
            major: "Biology",
            terms_accepted,
        });

        assert.equal(response.status, 400);
        assert.equal(response.body.error, "You must accept the terms and conditions.");
        const [rows] = await db.execute("SELECT 1 FROM ACCOUNT WHERE sfsu_email = ?", [email]);
        assert.equal(rows.length, 0);
    }
});

test("POST /api/register refuses a name with digits or symbols, and a missing or blank major", async () => {
    const badFields = [
        { name: "Sam3" },
        { name: "Sam_N" },
        { name: "<b>Sam</b>" },
        { name: "Sam  Nguyen" },
        { major: undefined },
        { major: "   " },
    ];

    for (const fields of badFields) {
        const email = testEmail();
        const response = await asGuest().post("/api/register").send({
            name: "Test Student",
            email,
            password: "Password123!",
            major: "Biology",
            terms_accepted: true,
            ...fields,
        });

        assert.equal(response.status, 400, JSON.stringify(fields));
        const [rows] = await db.execute("SELECT 1 FROM ACCOUNT WHERE sfsu_email = ?", [email]);
        assert.equal(rows.length, 0);
    }
});

test("POST /api/register accepts accented letters, hyphens and apostrophes in a name", async () => {
    const response = await asGuest().post("/api/register").send({
        name: "  José O’Brien-Nguyễn  ",
        email: testEmail(),
        password: "Password123!",
        major: "Biology",
        terms_accepted: true,
    });

    assert.equal(response.status, 201);
    assert.equal(response.body.account.name, "José O’Brien-Nguyễn");
});

test("PUT /api/me requires a login", async () => {
    const response = await asGuest().put("/api/me").send({});

    assert.equal(response.status, 401);
});

test("PUT /api/me saves the account profile and GET /api/me returns it", async () => {
    const agent = await loginAs(7);
    const saved = await agent.put("/api/me").send({
        name: "  Sam Nguyễn-Lê  ",
        major: "Data Science",
        account_bio: "",
        course_ids: [1],
        tag_ids: [14, 12],
    });

    assert.equal(saved.status, 200);
    assert.equal(saved.body.name, "Sam Nguyễn-Lê");
    assert.equal(saved.body.major, "Data Science");
    assert.equal(saved.body.account_bio, null);

    const read = await agent.get("/api/me");
    assert.equal(read.status, 200);
    assert.deepEqual(read.body.courses.map(course => course.course_id), [1]);
    assert.deepEqual(read.body.tags.map(tag => tag.tag_id).sort((a, b) => a - b), [12, 14]);
});

test("PUT /api/me with an unknown tag changes nothing", async () => {
    const agent = await loginAs(7);
    const before = (await agent.get("/api/me")).body;

    const response = await agent.put("/api/me").send({
        name: "Changed Name",
        major: "Biology",
        account_bio: null,
        course_ids: [],
        tag_ids: [999999],
    });

    assert.equal(response.status, 400);
    assert.deepEqual((await agent.get("/api/me")).body, before);
});

test("PUT /api/me refuses missing fields and a name that is too long", async () => {
    const agent = await loginAs(7);

    const missing = await agent.put("/api/me").send({ name: "Sam" });
    assert.equal(missing.status, 400);

    const tooLong = await agent.put("/api/me").send({
        name: "x".repeat(51), major: "Biology", account_bio: null, course_ids: [], tag_ids: [],
    });
    assert.equal(tooLong.status, 400);
});

test("PUT /api/me refuses a name with digits and a blank or null major, and changes nothing", async () => {
    const agent = await loginAs(7);
    const before = (await agent.get("/api/me")).body;
    const valid = { name: "Sam", major: "Biology", account_bio: null, course_ids: [], tag_ids: [] };

    for (const fields of [{ name: "Sam 3" }, { major: "  " }, { major: null }]) {
        const response = await agent.put("/api/me").send({ ...valid, ...fields });
        assert.equal(response.status, 400, JSON.stringify(fields));
    }

    assert.deepEqual((await agent.get("/api/me")).body, before);
});

test("runAsTransaction undoes every change when the work fails", async () => {
    const beforeIds = await getSelectedIds("studentTags", 7);

    await assert.rejects(runAsTransaction(async (connection) => {
        await replaceSelections(connection, "studentTags", 7, [1, 2, 3]);
        throw new Error("fail on purpose");
    }), /fail on purpose/);

    assert.deepEqual(await getSelectedIds("studentTags", 7), beforeIds);
});
