const db = require('../db');

// nit: try not to exceed 100 chars in one line
async function getPublicListing(connection, id, lock = false) {
    const [rows] = await connection.execute(`SELECT l.tutor_listing_id, l.tutor_account_id, l.session_length
        FROM TUTOR_LISTING l JOIN TUTOR_PROFILE p ON p.account_id=l.tutor_account_id
        JOIN ACCOUNT a ON a.account_id=p.account_id
        WHERE l.tutor_listing_id=? AND l.approval_status='Approved'
        AND p.approval_status='Approved' AND a.account_status='Active' ${lock ? 'FOR UPDATE' : ''}`, [id]);
    return rows[0];
}
async function getSchedule(connection, id) {
    const [rows] = await connection.execute(`SELECT DATE_FORMAT(start_date,'%Y-%m-%d') start_date,
        DATE_FORMAT(end_date,'%Y-%m-%d') end_date, TIME_FORMAT(start_time,'%H:%i') start_time,
        TIME_FORMAT(end_time,'%H:%i') end_time, recurrence FROM AVAILABILITY WHERE tutor_listing_id=?`, [id]);
    return rows;
}
async function getClock(connection) {
    const [[row]] = await connection.execute(`SELECT DATE_FORMAT(CURRENT_DATE,'%Y-%m-%d') today,
        TIME_FORMAT(CURRENT_TIME,'%H:%i:%s') now_time`);
    return row;
}
async function getBlocked(connection, from, to) {
    const [rows] = await connection.execute(`SELECT DATE_FORMAT(blocked_date,'%Y-%m-%d') day
        FROM BLOCKED_DATE WHERE blocked_date BETWEEN ? AND ?`, [from,to]);
    return new Set(rows.map(r=>r.day));
}
async function getTutorBookings(connection, tutor, from, to, lock = false) {
    const [rows] = await connection.execute(`SELECT appointment_id, student_account_id, tutor_listing_id,
        DATE_FORMAT(appointment_date,'%Y-%m-%d') appointment_date,
        TIME_FORMAT(appointment_time,'%H:%i') appointment_time, session_length, appointment_status
        FROM APPOINTMENT WHERE tutor_account_id=? AND appointment_date BETWEEN ? AND ?
        AND appointment_status IN ('Requested','Confirmed') ${lock ? 'FOR UPDATE' : ''}`, [tutor,from,to]);
    return rows;
}
async function getStudentConflicts(connection, student, date, time, length) {
    const [rows] = await connection.execute(`SELECT a.appointment_id, l.title listing_title,
        DATE_FORMAT(a.appointment_date,'%Y-%m-%d') appointment_date,
        TIME_FORMAT(a.appointment_time,'%H:%i') appointment_time,
        TIME_FORMAT(ADDTIME(a.appointment_time,SEC_TO_TIME(a.session_length*60)),'%H:%i') end_time,
        a.appointment_status FROM APPOINTMENT a LEFT JOIN TUTOR_LISTING l ON l.tutor_listing_id=a.tutor_listing_id
        WHERE a.student_account_id=? AND a.appointment_date=? AND a.appointment_status IN ('Requested','Confirmed')
        AND TIME_TO_SEC(a.appointment_time)<TIME_TO_SEC(?)+?*60
        AND TIME_TO_SEC(a.appointment_time)+a.session_length*60>TIME_TO_SEC(?) FOR UPDATE`, [student,date,time,length,time]);
    return rows;
}
async function insertRequest(connection, student, listing, date, time) {
    const [result] = await connection.execute(`INSERT INTO APPOINTMENT
        (student_account_id,tutor_account_id,tutor_listing_id,appointment_date,appointment_time,session_length,appointment_status)
        VALUES (?,?,?,?,?,?,'Requested')`, [student,listing.tutor_account_id,listing.tutor_listing_id,date,time,listing.session_length]);
    return {appointment_id:result.insertId, student_account_id:student,tutor_account_id:listing.tutor_account_id,
        tutor_listing_id:listing.tutor_listing_id,appointment_date:date,appointment_time:time,
        session_length:listing.session_length,appointment_status:'Requested'};
}
module.exports={db,getPublicListing,getSchedule,getClock,getBlocked,getTutorBookings,getStudentConflicts,insertRequest};
