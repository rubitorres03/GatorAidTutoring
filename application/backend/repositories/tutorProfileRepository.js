const db = require("../db");

async function findMyTutorProfile(accountId) {
    const [rows] = await db.execute(
        `SELECT account_id, tutor_profile_bio, session_modality,
                approval_status, reviewed_date, rejection_reason
         FROM TUTOR_PROFILE
         WHERE account_id = ?`,
        [accountId]
    );

    if (!rows.length) return null;

    const [courses] = await db.execute(
        `SELECT course_id
         FROM TUTOR_PROFILE_COURSE
         WHERE tutor_account_id = ?`,
        [accountId]
    );

    const [tags] = await db.execute(
        `SELECT tag_id
         FROM TUTOR_PROFILE_TAG
         WHERE tutor_account_id = ?`,
        [accountId]
    );

    return {
        ...rows[0],
        course_ids: courses.map(row => row.course_id),
        tag_ids: tags.map(row => row.tag_id),
    };
}

async function getTutorProfileOptions() {
    const [courses] = await db.execute(
        `SELECT c.course_id,
                CONCAT(d.department_abbreviation, ' ', c.course_number) AS code,
                c.course_name AS name
         FROM COURSE c
         JOIN DEPARTMENT d ON d.department_id = c.department_id
         ORDER BY d.department_abbreviation, c.course_number`
    );

    const [tags] = await db.execute(
        `SELECT tag_id, tag_name AS name, tag_category AS category
         FROM TAG
         ORDER BY tag_category, tag_name`
    );

    return {
        courses,
        tags,
        modalities: ["Online", "In Person", "Both"],
    };
}

async function insertTutorProfile(accountId, profile) {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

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

        for (const courseId of profile.course_ids) {
            await connection.execute(
                `INSERT INTO TUTOR_PROFILE_COURSE
                 (tutor_account_id, course_id)
                 VALUES (?, ?)`,
                [accountId, courseId]
            );
        }

        for (const tagId of profile.tag_ids) {
            await connection.execute(
                `INSERT INTO TUTOR_PROFILE_TAG
                 (tutor_account_id, tag_id)
                 VALUES (?, ?)`,
                [accountId, tagId]
            );
        }

        await connection.commit();

        return {
            account_id: accountId,
            tutor_profile_bio: profile.tutor_profile_bio,
            session_modality: profile.session_modality,
            approval_status: "Pending",
            course_ids: profile.course_ids,
            tag_ids: profile.tag_ids,
        };
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

module.exports = {
    findMyTutorProfile,
    getTutorProfileOptions,
    insertTutorProfile,
};
