const db = require("../db");
const { runAsTransaction } = require("./runAsTransaction");
const {
    getSelectedIds,
    replaceSelections,
} = require("./courseTagSelectionRepository");

async function findMyTutorProfile(accountId) {
    const [rows] = await db.execute(
        `SELECT account_id, tutor_profile_bio, session_modality,
                approval_status, reviewed_date, rejection_reason
         FROM TUTOR_PROFILE
         WHERE account_id = ?`,
        [accountId]
    );

    if (!rows.length) return null;

    const [courseIds, tagIds] = await Promise.all([
        getSelectedIds("tutorCourses", accountId),
        getSelectedIds("tutorTags", accountId),
    ]);

    return {
        ...rows[0],
        course_ids: courseIds,
        tag_ids: tagIds,
    };
}

async function insertTutorProfile(accountId, profile) {
    await runAsTransaction(async (connection) => {
        const [accounts] = await connection.execute(
            `SELECT role
             FROM ACCOUNT
             WHERE account_id = ? AND account_status = 'Active'
             FOR UPDATE`,
            [accountId]
        );

        if (!accounts.length || accounts[0].role !== "Student") {
            const error = new Error("Only active students can apply to tutor.");
            error.status = 403;
            throw error;
        }

        const [existing] = await connection.execute(
            "SELECT account_id FROM TUTOR_PROFILE WHERE account_id = ?",
            [accountId]
        );

        if (existing.length) {
            const error = new Error("You already have a tutor profile.");
            error.status = 409;
            throw error;
        }

        await connection.execute(
            `INSERT INTO TUTOR_PROFILE
             (account_id, tutor_profile_bio, session_modality, approval_status)
             VALUES (?, ?, ?, 'Pending')`,
            [
                accountId,
                profile.tutor_profile_bio,
                profile.session_modality,
            ]
        );

        await replaceSelections(connection, "tutorCourses", accountId, profile.course_ids);
        await replaceSelections(connection, "tutorTags", accountId, profile.tag_ids);
    });

    return {
        account_id: accountId,
        tutor_profile_bio: profile.tutor_profile_bio,
        session_modality: profile.session_modality,
        approval_status: "Pending",
        course_ids: profile.course_ids,
        tag_ids: profile.tag_ids,
    };
}

module.exports = {
    findMyTutorProfile,
    insertTutorProfile,
};
