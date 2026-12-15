const {
    countExistingCourses,
    findTagsByIds,
} = require("../repositories/courseTagCatalogRepository");

const SESSION_MODALITIES = ["Online", "In Person", "Both"];

// A name is words of letters from any alphabet (accented letters included),
// joined by a single space, hyphen or apostrophe. Both the straight ' and the
// curly ’ that phone keyboards type are allowed. Digits and symbols are not.
const NAME_PATTERN = /^[\p{L}\p{M}]+(?:[ '’-][\p{L}\p{M}]+)*$/u;
const NAME_MAX = 50;

// True for a name of 1-50 characters after trimming that fits NAME_PATTERN.
function validName(text) {
    if (typeof text !== "string") return false;

    const name = text.trim();
    return name.length > 0 && name.length <= NAME_MAX && NAME_PATTERN.test(name);
}

// An error the controllers send back as HTTP 400 with this message.
function badRequest(message) {
    const error = new Error(message);
    error.status = 400;
    return error;
}

// True for an array of distinct positive whole numbers (it may be empty).
function validIds(ids) {
    return Array.isArray(ids) &&
        ids.every(id => Number.isSafeInteger(id) && id > 0) &&
        new Set(ids).size === ids.length;
}

// Checks that every submitted course and tag ID exists. The ID arrays must
// already have passed validIds. Returns the submitted tags with their
// categories, so callers can apply category rules without another query.
async function checkCourseAndTagIdsExist(courseIds, tagIds) {
    if (await countExistingCourses(courseIds) !== courseIds.length) {
        throw badRequest("One or more selected courses do not exist.");
    }

    const tags = await findTagsByIds(tagIds);

    if (tags.length !== tagIds.length) {
        throw badRequest("One or more selected tags do not exist.");
    }

    return tags;
}

// Checks the fields of a tutor profile, used both when a tutor profile is
// created and when it is edited. Returns the cleaned values to save.
// Rules: bio of 1-500 characters after trimming, a valid session modality,
// at least one tag, and at least one course or a Subject tag (so every tutor
// profile says what the tutor teaches).
async function validateTutorInput(data) {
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

    if (!SESSION_MODALITIES.includes(session_modality)) {
        throw badRequest("Choose a valid session modality.");
    }

    if (!validIds(course_ids) || !validIds(tag_ids)) {
        throw badRequest("Invalid course or tag selection.");
    }

    if (tag_ids.length === 0) {
        throw badRequest("Select at least one tag.");
    }

    const tags = await checkCourseAndTagIdsExist(course_ids, tag_ids);
    const hasSubjectTag = tags.some(tag => tag.tag_category === "Subject");

    if (course_ids.length === 0 && !hasSubjectTag) {
        throw badRequest("Choose a course or a Subject tag.");
    }

    return {
        tutor_profile_bio: bio,
        session_modality,
        course_ids,
        tag_ids,
    };
}

module.exports = {
    SESSION_MODALITIES,
    NAME_PATTERN,
    validName,
    badRequest,
    validIds,
    checkCourseAndTagIdsExist,
    validateTutorInput,
};
