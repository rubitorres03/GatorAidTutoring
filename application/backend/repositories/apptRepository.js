const db = require("../db");

async function findMyStudentAppt(accId, apptId) {
    const [rows] = await db.execute(
        `SELECT
            a.appointment_id,
            a.student_account_id,
            a.tutor_account_id,
            a.tutor_listing_id,
            a.appointment_date,
            a.appointment_time,
            a.session_length,
            a.appointment_status,
            tutor.name AS tutor_name,
            tl.title AS listing_title,
            CASE
                WHEN r.review_id IS NULL THEN FALSE
                ELSE TRUE
            END AS has_review
         FROM APPOINTMENT a
         JOIN ACCOUNT tutor
           ON tutor.account_id = a.tutor_account_id
         LEFT JOIN TUTOR_LISTING tl
           ON tl.tutor_listing_id = a.tutor_listing_id
         LEFT JOIN REVIEW r
           ON r.appointment_id = a.appointment_id
         WHERE a.appointment_id = ?
           AND a.student_account_id = ?
         LIMIT 1`,
        [apptId, accId]
    );

    return rows[0] || null;
}

module.exports = {
    findMyStudentAppt,
};