const db = require("../db");

// Columns for a student's session card and the Rate Tutor page.
// The date and time are formatted in SQL: mysql2 would otherwise turn the
// DATE column into a JS Date, which is sent as a full UTC timestamp.
const STUDENT_APPT_SELECT = `
    SELECT
        a.appointment_id,
        a.student_account_id,
        a.tutor_account_id,
        a.tutor_listing_id,
        DATE_FORMAT(a.appointment_date, '%Y-%m-%d') AS appointment_date,
        TIME_FORMAT(a.appointment_time, '%H:%i') AS appointment_time,
        a.session_length,
        a.appointment_status,
        tutor.name AS tutor_name,
        tl.title AS listing_title,
        CONCAT(d.department_abbreviation, ' ', c.course_number) AS course_code,
        CASE
            WHEN r.review_id IS NULL THEN FALSE
            ELSE TRUE
        END AS has_review
     FROM APPOINTMENT a
     JOIN ACCOUNT tutor
       ON tutor.account_id = a.tutor_account_id
     LEFT JOIN TUTOR_LISTING tl
       ON tl.tutor_listing_id = a.tutor_listing_id
     LEFT JOIN COURSE c
       ON c.course_id = tl.course_id
     LEFT JOIN DEPARTMENT d
       ON d.department_id = c.department_id
     LEFT JOIN REVIEW r
       ON r.appointment_id = a.appointment_id`;

async function findMyStudentAppt(accId, apptId) {
    const [rows] = await db.execute(
        `${STUDENT_APPT_SELECT}
         WHERE a.appointment_id = ?
           AND a.student_account_id = ?
         LIMIT 1`,
        [apptId, accId]
    );

    return rows[0] || null;
}

// Every session the account booked as a student, oldest first
async function findMyStudentAppts(accId) {
    const [rows] = await db.execute(
        `${STUDENT_APPT_SELECT}
         WHERE a.student_account_id = ?
         ORDER BY a.appointment_date, a.appointment_time, a.appointment_id`,
        [accId]
    );

    return rows;
}

async function findRequestedTutorAppt(apptId, tutorAccId) {
    const [rows] = await db.execute(
        `SELECT *
         FROM APPOINTMENT
         WHERE appointment_id = ?
           AND tutor_account_id = ?
         LIMIT 1`,
        [apptId, tutorAccId]
    );

    return rows[0] || null;
}

async function updateTutorApptStatus(apptId, tutorAccId, status) {
    const [result] = await db.execute(
        `UPDATE APPOINTMENT
         SET appointment_status = ?
         WHERE appointment_id = ?
           AND tutor_account_id = ?
           AND appointment_status = 'Requested'`,
        [status, apptId, tutorAccId]
    );

    return result.affectedRows;
}

async function findStudentApptForCancel(apptId, studentAccId) {
    const [rows] = await db.execute(
        `SELECT *
         FROM APPOINTMENT
         WHERE appointment_id = ?
           AND student_account_id = ?
         LIMIT 1`,
        [apptId, studentAccId]
    );

    return rows[0] || null;
}

async function findTutorAppt(apptId, tutorAccId) {
    const [rows] = await db.execute(
        `SELECT *
         FROM APPOINTMENT
         WHERE appointment_id = ?
           AND tutor_account_id = ?
         LIMIT 1`,
        [apptId, tutorAccId]
    );

    return rows[0] || null;
}

async function cancelStudentAppt(apptId, studentAccId) {
    const [result] = await db.execute(
        `UPDATE APPOINTMENT
         SET appointment_status = 'Cancelled'
         WHERE appointment_id = ?
           AND student_account_id = ?
           AND appointment_status IN ('Requested', 'Confirmed')`,
        [apptId, studentAccId]
    );

    return result.affectedRows;
}

async function cancelTutorAppt(apptId, tutorAccId) {
    const [result] = await db.execute(
        `UPDATE APPOINTMENT
         SET appointment_status = 'Cancelled'
         WHERE appointment_id = ?
           AND tutor_account_id = ?
           AND appointment_status = 'Confirmed'`,
        [apptId, tutorAccId]
    );

    return result.affectedRows;
}

// this is db maintenance: sets status to "Cancelled" once appt starts
async function cancelStartedRequestedTutorAppts(tutorAccId) {
    const [result] = await db.execute(
        `UPDATE APPOINTMENT
         SET appointment_status = 'Cancelled'
         WHERE tutor_account_id = ?
           AND appointment_status = 'Requested'
           AND TIMESTAMP(appointment_date, appointment_time) <= CURRENT_TIMESTAMP`,
        [tutorAccId]
    );

    return result.affectedRows;
}

async function findMyTutorAppts(tutorAccId) {
    const [rows] = await db.execute(
        `SELECT
            ap.appointment_id,
            ap.student_account_id,
            ap.tutor_account_id,
            ap.tutor_listing_id,
            ap.appointment_date,
            ap.appointment_time,
            ap.session_length,
            ap.appointment_status,
            student.name AS student_name,
            tl.title AS listing_title,
            CONCAT(d.department_abbreviation, ' ', c.course_number)
                AS course_code,
            CASE
                WHEN r.review_id IS NULL THEN 0
                ELSE 1
            END AS has_review
         FROM APPOINTMENT ap
         JOIN ACCOUNT student
           ON student.account_id = ap.student_account_id
         LEFT JOIN TUTOR_LISTING tl
           ON tl.tutor_listing_id = ap.tutor_listing_id
         LEFT JOIN COURSE c
           ON c.course_id = tl.course_id
         LEFT JOIN DEPARTMENT d
           ON d.department_id = c.department_id
         LEFT JOIN REVIEW r
           ON r.appointment_id = ap.appointment_id
         WHERE ap.tutor_account_id = ?
         ORDER BY ap.appointment_date ASC, ap.appointment_time ASC`,
        [tutorAccId]
    );

    return rows;
}

async function completeTutorAppt(tutorAccId, apptId) {
    const [result] = await db.execute(
        `UPDATE APPOINTMENT
         SET appointment_status = 'Completed'
         WHERE appointment_id = ?
           AND tutor_account_id = ?
           AND appointment_status = 'Confirmed'
           AND TIMESTAMP(appointment_date, appointment_time)
               <= CURRENT_TIMESTAMP`,
        [apptId, tutorAccId]
    );

    return result.affectedRows;
}

module.exports = {
    findMyStudentAppt,
    findMyStudentAppts,
    findRequestedTutorAppt,
    updateTutorApptStatus,
    findStudentApptForCancel,
    findTutorAppt,
    cancelStudentAppt,
    cancelTutorAppt,
    cancelStartedRequestedTutorAppts,
    findMyTutorAppts,
    completeTutorAppt
};
