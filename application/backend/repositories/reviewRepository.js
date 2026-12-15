const db = require("../db");

async function findAppt(apptId) {
    const [rows] = await db.execute(
        `SELECT appointment_id, student_account_id, tutor_account_id, appointment_status
         FROM APPOINTMENT
         WHERE appointment_id = ?
         LIMIT 1`,
        [apptId]
    );

    return rows[0] || null;
}

async function findReviewByApptId(apptId) {
    const [rows] = await db.execute(
        `SELECT *
         FROM REVIEW
         WHERE appointment_id = ?
         LIMIT 1`,
        [apptId]
    );

    return rows[0] || null;
}

// For Easy fix to make them auto approve. Change it from Pending to Approved
async function insertReview(apptId, rating, text) {
    const [result] = await db.execute(
        `INSERT INTO REVIEW (appointment_id, review_rating, review_text, approval_status)
         VALUES (?, ?, ?, 'Pending')`,
        [apptId, rating, text || null]
    );

    return result.insertId;
}

async function findApprovedReviewsByTutor(tutorAccId) {
    const [rows] = await db.execute(
        `SELECT r.review_id, r.appointment_id, r.review_rating, r.review_text, r.reviewed_date, s.name AS student_name
         FROM REVIEW r
         JOIN APPOINTMENT a
         ON a.appointment_id = r.appointment_id
         JOIN ACCOUNT s
         ON s.account_id = a.student_account_id
         WHERE a.tutor_account_id = ?
         AND r.approval_status = 'Approved'
         ORDER BY r.review_id DESC`,
        [tutorAccId]
    );

    return rows;
}

module.exports = {
    findAppt,
    findReviewByApptId,
    insertReview,
    findApprovedReviewsByTutor,
};