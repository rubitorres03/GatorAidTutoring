const db = require("../db");
const {
    findMyTutorProfile,
    getTutorProfileOptions,
    insertTutorProfile,
} = require("../repositories/tutorProfileRepository");

function badRequest(message) {
    const error = new Error(message);
    error.status = 400;
    return error;
}

function validIds(ids) {
    return Array.isArray(ids) &&
        ids.every(id => Number.isSafeInteger(id) && id > 0) &&
        new Set(ids).size === ids.length;
}

async function createMyTutorProfile(accountId, data) {
    if (!data || typeof data !== "object" || Array.isArray(data)) {
        throw badRequest("Invalid tutor profile information.");
    }

    const {
        tutor_profile_bio,
        session_modality,
        course_ids,
        tag_ids,
    } = data;

    if (typeof tutor_profile_bio !== "string") {
        throw badRequest("A tutor biography is required.");
    }

    const bio = tutor_profile_bio.trim();

    if (!bio || bio.length > 500) {
        throw badRequest("Biography must be between 1 and 500 characters.");
    }

    if (!["Online", "In Person", "Both"].includes(session_modality)) {
        throw badRequest("Choose a valid session modality.");
    }

    if (!validIds(course_ids) || !validIds(tag_ids)) {
        throw badRequest("Invalid course or tag selection.");
    }

    if (tag_ids.length === 0) {
        throw badRequest("Select at least one tag.");
    }

    const [courseRows] = course_ids.length
        ? await db.query(
            "SELECT course_id FROM COURSE WHERE course_id IN (?)",
            [course_ids]
        )
        : [[]];

    if (courseRows.length !== course_ids.length) {
        throw badRequest("One or more selected courses do not exist.");
    }

    const [tagRows] = await db.query(
        "SELECT tag_id, tag_category FROM TAG WHERE tag_id IN (?)",
        [tag_ids]
    );

    if (tagRows.length !== tag_ids.length) {
        throw badRequest("One or more selected tags do not exist.");
    }

    const hasSubjectTag = tagRows.some(
        tag => tag.tag_category === "Subject"
    );

    if (course_ids.length === 0 && !hasSubjectTag) {
        throw badRequest("Choose a course or a Subject tag.");
    }

    return insertTutorProfile(accountId, {
        tutor_profile_bio: bio,
        session_modality,
        course_ids,
        tag_ids,
    });
}

module.exports = {
    findMyTutorProfile,
    getTutorProfileOptions,
    createMyTutorProfile
};
