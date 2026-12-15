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

// Sets the status only while the appointment still has one of fromStatuses,
// so a change made in between (for example the student cancelling) is not
// overwritten.
async function updateTutorApptStatus(apptId, tutorAccId, status, fromStatuses) {
    const placeholders = fromStatuses.map(() => "?").join(", ");
    const [result] = await db.execute(
        `UPDATE APPOINTMENT
         SET appointment_status = ?
         WHERE appointment_id = ?
           AND tutor_account_id = ?
           AND appointment_status IN (${placeholders})`,
        [status, apptId, tutorAccId, ...fromStatuses]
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

// One of the tutor's appointments, with the date as YYYY-MM-DD and the time
// as HH:MM so they can be matched against the listing's schedule.
async function findTutorApptForSessionCancel(apptId, tutorAccId) {
    const [rows] = await db.execute(
        `SELECT appointment_id,
                student_account_id,
                tutor_account_id,
                tutor_listing_id,
                DATE_FORMAT(appointment_date, '%Y-%m-%d') AS appointment_date,
                TIME_FORMAT(appointment_time, '%H:%i') AS appointment_time,
                session_length,
                appointment_status
         FROM APPOINTMENT
         WHERE appointment_id = ?
           AND tutor_account_id = ?
         LIMIT 1`,
        [apptId, tutorAccId]
    );

    return rows[0] || null;
}

// Cancels one direct appointment (one with no listing) that is still
// Requested or Confirmed.
async function cancelTutorAppt(apptId, tutorAccId) {
    const [result] = await db.execute(
        `UPDATE APPOINTMENT
         SET appointment_status = 'Cancelled'
         WHERE appointment_id = ?
           AND tutor_account_id = ?
           AND appointment_status IN ('Requested', 'Confirmed')`,
        [apptId, tutorAccId]
    );

    return result.affectedRows;
}

// Cancels every Requested or Confirmed appointment in one listing session
// (listing + date + start time). Completed and already Cancelled rows are
// left as they are, and no row is deleted, so students still see what
// happened to their request.
async function cancelListingSessionAppts(connection, tutorAccId, listingId, date, time) {
    const [result] = await connection.execute(
        `UPDATE APPOINTMENT
         SET appointment_status = 'Cancelled'
         WHERE tutor_account_id = ?
           AND tutor_listing_id = ?
           AND appointment_date = ?
           AND TIME_FORMAT(appointment_time, '%H:%i') = ?
           AND appointment_status IN ('Requested', 'Confirmed')`,
        [tutorAccId, listingId, date, time]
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

// Create a tutoring appointment request. Only an Approved listing can be
// booked, and the tutor can't book their own listing.
async function createAppointment(accId, data) {
    const [listings] = await db.execute(
        `SELECT tutor_listing_id, tutor_account_id, session_length
         FROM TUTOR_LISTING
         WHERE tutor_listing_id = ?
           AND approval_status = 'Approved'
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
        error.status = 403;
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
            listing.session_length,
        ]
    );

    return findMyStudentAppt(accId, result.insertId);
}

module.exports = {
    createAppointment,
    findMyStudentAppt,
    findMyStudentAppts,
    findRequestedTutorAppt,
    updateTutorApptStatus,
    findStudentApptForCancel,
    findTutorAppt,
    cancelStudentAppt,
    findTutorApptForSessionCancel,
    cancelTutorAppt,
    cancelListingSessionAppts,
    cancelStartedRequestedTutorAppts,
    findMyTutorAppts,
    completeTutorAppt
};
