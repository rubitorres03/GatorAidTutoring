const bcrypt = require("bcryptjs");
const db = require("../db");
const {
    findAccountByEmail,
    createAccount,
    findAccountProfile,
    findAccountProfilePicture,
    updateAccountProfileFields,
    findCurrentLevelStats,
    findAppt
} = require("../repositories/accountRepository");
const { replaceSelections } = require("../repositories/courseTagSelectionRepository");
const { runAsTransaction } = require("../repositories/runAsTransaction");
const { getProfileOptions } = require("./profileOptionsService");
const {
    badRequest,
    validName,
    validIds,
    checkCourseAndTagIdsExist,
} = require("./validation");

const MAJOR_MAX = 100;

// True for a major of 1-100 characters after trimming.
function validMajor(text) {
    return typeof text === "string" &&
        text.trim().length > 0 &&
        text.trim().length <= MAJOR_MAX;
}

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
// The name may only hold letters, spaces, hyphens and apostrophes, and a
// major is required. course_ids and tag_ids are optional. terms_accepted
// must be true.
async function registerAccount(data) {
    const { name, email, password, major, course_ids, tag_ids, terms_accepted } = data || {};

    if (
        typeof name !== "string" ||
        typeof email !== "string" ||
        typeof password !== "string" ||
        typeof major !== "string"
    ) {
        const error = new Error("Invalid registration information.");
        error.status = 400;
        throw error;
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanMajor = major.trim();

    if (
        !validName(cleanName) ||
        !validMajor(cleanMajor) ||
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
// courses and tags. Every field must be sent, as the form shows them all.
// The name follows the same rule as registration and the major is required;
// account_bio may be null or blank to clear it, and the course and tag lists
// may be empty. Returns the updated account profile.
async function updateMyAccountProfile(accountId, data) {
    if (!data || typeof data !== "object" || Array.isArray(data)) {
        throw badRequest("Invalid account profile information.");
    }

    const { name, major, account_bio, course_ids, tag_ids } = data;

    if (!validName(name)) {
        throw badRequest(
            "Name must be 1-50 characters: letters, spaces, hyphens and apostrophes only."
        );
    }

    if (major === undefined || account_bio === undefined ||
        course_ids === undefined || tag_ids === undefined) {
        throw badRequest("Send name, major, account_bio, course_ids and tag_ids.");
    }

    if (!validMajor(major)) {
        throw badRequest(`Major must be between 1 and ${MAJOR_MAX} characters.`);
    }

    const fields = {
        name: name.trim(),
        major: major.trim(),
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

async function getStatistics(accountId) {
    if (!validIds([accountId])) {
        const error = new Error("Account not found.");
        error.status = 404;
        throw error;
    }

    const stats = await findCurrentLevelStats(accountId);

    if (!stats) {
        const error = new Error("Account not found.");
        error.status = 404;
        throw error;
    }

    return stats;
}


async function updateGameStats(accountId, apptId) {
    const sessionCheckpoints = [
        { level: 1, threshold: 5 },
        { level: 2, threshold: 10 },
        { level: 3, threshold: 15 },
        { level: 4, threshold: 20 },
        { level: 5, threshold: 25 },
        { level: 6, threshold: 30 }
    ];

    const timeCheckpoints = [
        { level: 1, threshold: 1 },
        { level: 2, threshold: 2 },
        { level: 3, threshold: 5 },
        { level: 4, threshold: 10 },
        { level: 5, threshold: 15 },
        { level: 6, threshold: 20 }
    ];

    const appt = await findAppt(apptId);

    if (!appt || appt.appointment_status !== "Completed") {
        throw new Error("Appointment is not completed.");
    }

    if (Number(appt.tutor_account_id) !== Number(accountId)) {
        throw new Error("You are not authorized to update these statistics.");
    }

    const studentId = appt.student_account_id;
    const sessionLength = Number(appt.session_length);

    if (!Number.isFinite(sessionLength) || sessionLength <= 0) {
        throw new Error("Invalid appointment session length.");
    }

    return db.transaction(async (trx) => {

        // Record this appointment. The primary key prevents duplicates.
        const [insertResult] = await trx.execute(
            `INSERT IGNORE INTO COUNTED_APPOINTMENTS
             (appointment_id, student_account_id)
             VALUES (?, ?)`,
            [apptId, studentId]
        );

        // If nothing was inserted, this appointment was already counted.
        if (insertResult.affectedRows === 0) {
            const curr_vals = await findCurrentLevelStats(studentId);

            return {
                ...curr_vals,
                alreadyCounted: true
            };
        }

        // Increment statistics only for a newly recorded appointment.
        await trx.execute(
            `UPDATE ACCOUNT
             SET num_sessions = num_sessions + 1,
                 num_hour = num_hour + ?
             WHERE account_id = ?
             AND account_status = 'Active'`,
            [sessionLength / 60, studentId]
        );

        const curr_vals = await findCurrentLevelStats(studentId);

        if (!curr_vals) {
            throw new Error("Student account not found.");
        }

        let sessionLevel = 0;
        let timeLevel = 0;

        for (const checkpoint of sessionCheckpoints) {
            if (curr_vals.num_sessions >= checkpoint.threshold) {
                sessionLevel = checkpoint.level;
            }
        }

        for (const checkpoint of timeCheckpoints) {
            if (curr_vals.num_hour >= checkpoint.threshold) {
                timeLevel = checkpoint.level;
            }
        }

        await trx.execute(
            `UPDATE ACCOUNT
             SET session_lvl = ?,
                 time_lvl = ?
             WHERE account_id = ?`,
            [sessionLevel, timeLevel, studentId]
        );

        return {
            num_sessions: curr_vals.num_sessions,
            num_hour: curr_vals.num_hour,
            session_lvl: sessionLevel,
            time_lvl: timeLevel,
            alreadyCounted: false
        };
    });
}


module.exports = {
    registerAccount,
    findAccountProfile,
    findAccountProfilePicture,
    updateMyAccountProfile,
    getProfileOptions,
    updateGameStats,
    getStatistics
};
