
const db = require("../db");

// Find one appointment belonging to a student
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

// Find one appointment belonging to a tutor
async function findMyTutorAppt(accId, apptId) {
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
            student.name AS student_name,
            tl.title AS listing_title,
            CASE
                WHEN r.review_id IS NULL THEN FALSE
                ELSE TRUE
            END AS has_review
         FROM APPOINTMENT a
         JOIN ACCOUNT student
           ON student.account_id = a.student_account_id
         LEFT JOIN TUTOR_LISTING tl
           ON tl.tutor_listing_id = a.tutor_listing_id
         LEFT JOIN REVIEW r
           ON r.appointment_id = a.appointment_id
         WHERE a.appointment_id = ?
           AND a.tutor_account_id = ?
         LIMIT 1`,
        [apptId, accId]
    );

    return rows[0] || null;
}

// Create a tutoring appointment request
async function createAppointment(accId, data) {
    const [listings] = await db.execute(
        `SELECT tutor_listing_id, tutor_account_id
         FROM TUTOR_LISTING
         WHERE tutor_listing_id = ?
         LIMIT 1`,
        [data.tutorListingId]
    );

    if (listings.length === 0) {
        const error = new Error("Tutoring listing not found.");
        error.status = 404;
        throw error;
    }

    const listing = listings[0];

    if (Number(listing.tutor_account_id) === Number(accId)) {
        const error = new Error("You cannot book your own listing.");
        error.status = 400;
        throw error;
    }

    const [result] = await db.execute(
        `INSERT INTO APPOINTMENT (
            student_account_id,
            tutor_account_id,
            tutor_listing_id,
            appointment_date,
            appointment_time,
            session_length,
            appointment_status
        )
        VALUES (?, ?, ?, ?, ?, ?, 'Requested')`,
        [
            accId,
            listing.tutor_account_id,
            listing.tutor_listing_id,
            data.appointmentDate,
            data.appointmentTime,
            data.sessionLength,
        ]
    );

    return findMyStudentAppt(accId, result.insertId);
}

module.exports = {
    findMyStudentAppt,
    findMyTutorAppt,
    createAppointment,
};
