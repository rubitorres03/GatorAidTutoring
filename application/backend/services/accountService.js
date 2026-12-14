const bcrypt = require("bcryptjs");
const {
    findAccountByEmail,
    createAccount,
    findAccountProfile,
    findAccountProfilePicture,
    updateAccountProfileFields,
} = require("../repositories/accountRepository");
const { replaceSelections } = require("../repositories/courseTagSelectionRepository");
const { runAsTransaction } = require("../repositories/runAsTransaction");
const { getProfileOptions } = require("./profileOptionsService");
const {
    badRequest,
    validIds,
    checkCourseAndTagIdsExist,
} = require("./validation");

// Checks optional course and tag picks sent with a form. A field that is left
// out counts as no picks. Returns the IDs to save.
async function cleanOptionalPicks(courseIds = [], tagIds = []) {
    if (!validIds(courseIds) || !validIds(tagIds)) {
        throw badRequest("Invalid course or tag selection.");
    }

    await checkCourseAndTagIdsExist(courseIds, tagIds);

    return { courseIds, tagIds };
}

// Creates an account, and saves the courses and tags picked at sign-up in
// the same transaction, so a failed save never leaves a half-made account.
// course_ids and tag_ids are optional; without them registration works
// exactly as before. terms_accepted must be true.
async function registerAccount(data) {
    const { name, email, password, major, course_ids, tag_ids, terms_accepted } = data || {};

    if (
        typeof name !== "string" ||
        typeof email !== "string" ||
        typeof password !== "string" ||
        (major !== undefined && typeof major !== "string")
    ) {
        const error = new Error("Invalid registration information.");
        error.status = 400;
        throw error;
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanMajor = major?.trim() || null;

    if (
        !cleanName ||
        cleanName.length > 50 ||
        (cleanMajor && cleanMajor.length > 100) ||
        cleanEmail.length > 255 ||
        !/^[^\s@]+@sfsu\.edu$/.test(cleanEmail)
    ) {
        const error = new Error("Enter valid name, major, and SFSU email.");
        error.status = 400;
        throw error;
    }

    if (password.length < 8 || bcrypt.truncates(password)) {
        const error = new Error(
            "Password must be at least 8 characters and no more than 72 UTF-8 bytes."
        );
        error.status = 400;
        throw error;
    }

    // No account is created until the terms and conditions are accepted.
    // Only the boolean true counts, so a value like "false" is not read as yes.
    if (terms_accepted !== true) {
        throw badRequest("You must accept the terms and conditions.");
    }

    const { courseIds, tagIds } = await cleanOptionalPicks(course_ids, tag_ids);

    const existing = await findAccountByEmail(cleanEmail);

    if (existing) {
        const error = new Error("An account with this email already exists.");
        error.status = 409;
        throw error;
    }

    const passwordHash = await bcrypt.hash(password, 12);

    try {
        const account = await runAsTransaction(async (connection) => {
            const created = await createAccount({
                name: cleanName,
                email: cleanEmail,
                passwordHash,
                major: cleanMajor,
            }, connection);

            await replaceSelections(connection, "studentCourses", created.account_id, courseIds);
            await replaceSelections(connection, "studentTags", created.account_id, tagIds);

            return created;
        });

        return { ...account, course_ids: courseIds, tag_ids: tagIds };
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            const conflict = new Error("An account with this email already exists.");
            conflict.status = 409;
            throw conflict;
        }
        throw error;
    }
}

// Trims an optional text field. null or blank text clears the field.
function cleanOptionalText(value, fieldLabel, maxLength) {
    if (value === null) return null;

    if (typeof value !== "string") {
        throw badRequest(`${fieldLabel} must be text or null.`);
    }

    const clean = value.trim();

    if (clean.length > maxLength) {
        throw badRequest(`${fieldLabel} must be at most ${maxLength} characters.`);
    }

    return clean || null;
}

// Replaces the editable fields of the logged-in account's account profile
// (the student side of the account): name, major, bio, and its picked
// courses and tags. Every field must be sent, as the form shows them all;
// major and account_bio may be null or blank to clear them, and the course
// and tag lists may be empty. Returns the updated account profile.
async function updateMyAccountProfile(accountId, data) {
    if (!data || typeof data !== "object" || Array.isArray(data)) {
        throw badRequest("Invalid account profile information.");
    }

    const { name, major, account_bio, course_ids, tag_ids } = data;

    if (typeof name !== "string" || !name.trim() || name.trim().length > 50) {
        throw badRequest("Name must be between 1 and 50 characters.");
    }

    if (major === undefined || account_bio === undefined ||
        course_ids === undefined || tag_ids === undefined) {
        throw badRequest("Send name, major, account_bio, course_ids and tag_ids.");
    }

    const fields = {
        name: name.trim(),
        major: cleanOptionalText(major, "Major", 100),
        account_bio: cleanOptionalText(account_bio, "Bio", 500),
    };

    const { courseIds, tagIds } = await cleanOptionalPicks(course_ids, tag_ids);

    await runAsTransaction(async (connection) => {
        const updated = await updateAccountProfileFields(connection, accountId, fields);

        if (!updated) {
            const error = new Error("Account not found.");
            error.status = 404;
            throw error;
        }

        await replaceSelections(connection, "studentCourses", accountId, courseIds);
        await replaceSelections(connection, "studentTags", accountId, tagIds);
    });

    return findAccountProfile(accountId);
}

module.exports = {
    registerAccount,
    findAccountProfile,
    findAccountProfilePicture,
    updateMyAccountProfile,
    getProfileOptions,
};
