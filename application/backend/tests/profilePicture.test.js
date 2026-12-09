// API tests for uploading, viewing and removing profile pictures.
// Mock accounts start with no picture, and every picture saved here is
// removed afterwards so the tests can be rerun.
//
// Run: npm test   (from application/backend)

const { test, after } = require("node:test");
const assert = require("node:assert/strict");
const db = require("../db");
const { loginAs, asGuest } = require("./helpers");

// Close the MySQL pool even when restoring fails, so the test run can exit
after(async () => {
    try {
        await db.execute(
            `UPDATE ACCOUNT
             SET profile_picture = NULL, profile_picture_type = NULL, profile_picture_thumbnail = NULL
             WHERE account_id IN (2, 7)`
        );
    } finally {
        await db.end();
    }
});

// Small fake files that start with the real JPEG and PNG signatures, which
// is all the upload check reads.
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200, 1)]);
const PNG = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    Buffer.alloc(200, 2),
]);
const TEXT = Buffer.from("this is not an image");

function upload(agent, picture, thumbnail) {
    return agent
        .put("/api/me/profile-picture")
        .attach("picture", picture, "picture.bin")
        .attach("thumbnail", thumbnail, "thumbnail.bin");
}

test("uploading requires a login", async () => {
    const response = await upload(asGuest(), PNG, JPEG);

    assert.equal(response.status, 401);
});

test("a student uploads a picture and sees it, but nobody else can", async () => {
    const student = await loginAs(7);
    const saved = await upload(student, PNG, JPEG);

    assert.equal(saved.status, 200);
    assert.equal(saved.body.profile_picture_url, "/api/me/profile-picture");

    const own = await student.get("/api/me/profile-picture");
    assert.equal(own.status, 200);
    assert.equal(own.headers["content-type"], "image/png");
    assert.deepEqual(own.body, PNG);

    const ownById = await student.get("/api/accounts/7/thumbnail");
    assert.equal(ownById.status, 200);
    assert.equal(ownById.headers["content-type"], "image/jpeg");

    // Student account profiles are private
    const otherAccount = await loginAs(2);
    assert.equal((await otherAccount.get("/api/accounts/7/picture")).status, 404);
    assert.equal((await asGuest().get("/api/accounts/7/picture")).status, 404);
});

test("an Approved tutor's picture can be seen by a guest", async () => {
    const tutor = await loginAs(2);
    assert.equal((await upload(tutor, JPEG, JPEG)).status, 200);

    const picture = await asGuest().get("/api/accounts/2/picture");
    assert.equal(picture.status, 200);
    assert.equal(picture.headers["content-type"], "image/jpeg");
    assert.equal(picture.headers["x-content-type-options"], "nosniff");

    const thumbnail = await asGuest().get("/api/accounts/2/thumbnail");
    assert.equal(thumbnail.status, 200);
});

test("files that are not JPEG or PNG are refused", async () => {
    const student = await loginAs(7);

    assert.equal((await upload(student, TEXT, JPEG)).status, 400);
    // The thumbnail must be a JPEG
    assert.equal((await upload(student, PNG, PNG)).status, 400);
});

test("a missing thumbnail is refused", async () => {
    const student = await loginAs(7);
    const response = await student
        .put("/api/me/profile-picture")
        .attach("picture", PNG, "picture.png");

    assert.equal(response.status, 400);
});

test("files that are too large are refused with 413", async () => {
    const student = await loginAs(7);

    const bigThumbnail = Buffer.concat([JPEG, Buffer.alloc(70000)]);
    assert.equal((await upload(student, PNG, bigThumbnail)).status, 413);

    const bigPicture = Buffer.concat([PNG, Buffer.alloc(10 * 1024 * 1024)]);
    assert.equal((await upload(student, bigPicture, JPEG)).status, 413);
});

test("removing the picture removes it everywhere", async () => {
    const student = await loginAs(7);
    assert.equal((await upload(student, PNG, JPEG)).status, 200);

    const removed = await student.delete("/api/me/profile-picture");
    assert.equal(removed.status, 200);
    assert.equal(removed.body.profile_picture_url, null);

    assert.equal((await student.get("/api/me/profile-picture")).status, 404);
    assert.equal((await student.get("/api/accounts/7/thumbnail")).status, 404);
});

test("an invalid account ID answers 404", async () => {
    assert.equal((await asGuest().get("/api/accounts/abc/picture")).status, 404);
    assert.equal((await asGuest().get("/api/accounts/0/thumbnail")).status, 404);
});
