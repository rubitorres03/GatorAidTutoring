// API tests for editing a tutor profile (PUT /api/me/tutor-profile).
// Only an Approved tutor profile can be edited. Rows changed here are
// restored afterwards so the tests can be rerun.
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

let original;

before(async () => {
    const [[profile]] = await db.execute(
        `SELECT tutor_profile_bio, session_modality, approval_status,
                reviewed_by_account_id, reviewed_date
         FROM TUTOR_PROFILE WHERE account_id = 2`
    );
    original = {
        ...profile,
        courseIds: await getSelectedIds("tutorCourses", 2),
        tagIds: await getSelectedIds("tutorTags", 2),
    };
});

// Close the MySQL pool even when restoring fails, so the test run can exit
after(async () => {
    try {
        await db.execute(
            "UPDATE TUTOR_PROFILE SET tutor_profile_bio = ?, session_modality = ? WHERE account_id = 2",
            [original.tutor_profile_bio, original.session_modality]
        );
        await runAsTransaction(async (connection) => {
            await replaceSelections(connection, "tutorCourses", 2, original.courseIds);
            await replaceSelections(connection, "tutorTags", 2, original.tagIds);
        });
    } finally {
        await db.end();
    }
});

const validEdit = {
    tutor_profile_bio: "  Updated bio for testing.  ",
    session_modality: "Online",
    course_ids: [1, 2],
    tag_ids: [7, 16],
};

test("PUT /api/me/tutor-profile requires a login", async () => {
    const response = await asGuest().put("/api/me/tutor-profile").send(validEdit);

    assert.equal(response.status, 401);
});

test("an Approved tutor profile is edited and stays Approved", async () => {
    const agent = await loginAs(2);
    const response = await agent.put("/api/me/tutor-profile").send(validEdit);

    assert.equal(response.status, 200);
    assert.equal(response.body.tutor_profile_bio, "Updated bio for testing.");
    assert.equal(response.body.session_modality, "Online");
    assert.deepEqual(response.body.course_ids, [1, 2]);
    assert.deepEqual(response.body.tag_ids, [7, 16]);

    const [[row]] = await db.execute(
        `SELECT approval_status, reviewed_by_account_id, reviewed_date
         FROM TUTOR_PROFILE WHERE account_id = 2`
    );
    assert.equal(row.approval_status, "Approved");
    assert.equal(row.reviewed_by_account_id, original.reviewed_by_account_id);
    assert.deepEqual(row.reviewed_date, original.reviewed_date);

    const read = await agent.get("/api/me/tutor-profile");
    assert.equal(read.body.tutor_profile_bio, "Updated bio for testing.");
});

test("a Pending tutor profile cannot be edited", async () => {
    const agent = await loginAs(6);
    const response = await agent.put("/api/me/tutor-profile").send(validEdit);

    assert.equal(response.status, 403);
    const [[row]] = await db.execute(
        "SELECT tutor_profile_bio FROM TUTOR_PROFILE WHERE account_id = 6"
    );
    assert.notEqual(row.tutor_profile_bio, "Updated bio for testing.");
});

test("an account with no tutor profile gets 404", async () => {
    const agent = await loginAs(7);
    const response = await agent.put("/api/me/tutor-profile").send(validEdit);

    assert.equal(response.status, 404);
});

test("creating a tutor profile saves its courses and tags as Pending", async () => {
    const agent = await loginAs(7);

    try {
        const response = await agent.post("/api/me/tutor-profile").send({
            tutor_profile_bio: "New tutor for testing.",
            session_modality: "Both",
            course_ids: [2],
            tag_ids: [14],
        });

        assert.equal(response.status, 201);
        assert.equal(response.body.profile.approval_status, "Pending");
        assert.deepEqual(await getSelectedIds("tutorCourses", 7), [2]);
        assert.deepEqual(await getSelectedIds("tutorTags", 7), [14]);

        const again = await agent.post("/api/me/tutor-profile").send({
            tutor_profile_bio: "Second try.",
            session_modality: "Both",
            course_ids: [2],
            tag_ids: [14],
        });
        assert.equal(again.status, 409);
    } finally {
        // Account 7 has no tutor profile in the mock data; its junction rows
        // are deleted with it
        await db.execute("DELETE FROM TUTOR_PROFILE WHERE account_id = 7");
    }
});

test("tutor profile rules are the same as at creation", async () => {
    const agent = await loginAs(2);

    const noTags = await agent.put("/api/me/tutor-profile").send({ ...validEdit, tag_ids: [] });
    assert.equal(noTags.status, 400);

    // No course and no Subject tag (tag 7 is an Expertise tag)
    const nothingTaught = await agent.put("/api/me/tutor-profile").send({
        ...validEdit, course_ids: [], tag_ids: [7],
    });
    assert.equal(nothingTaught.status, 400);

    const badModality = await agent.put("/api/me/tutor-profile").send({
        ...validEdit, session_modality: "Telepathy",
    });
    assert.equal(badModality.status, 400);
});
