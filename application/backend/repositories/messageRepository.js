const db = require("../db");

async function findApprovedTutor(tutorAccId) {
    const [rows] = await db.execute(
        `SELECT a.account_id
         FROM ACCOUNT a
         JOIN TUTOR_PROFILE tp
           ON tp.account_id = a.account_id
         WHERE a.account_id = ?
           AND a.account_status = 'Active'
           AND tp.approval_status = 'Approved'
         LIMIT 1`,
        [tutorAccId]
    );

    return rows[0] || null;
}

async function findApprovedListing(listingId, tutorAccId) {
    const [rows] = await db.execute(
        `SELECT tutor_listing_id
         FROM TUTOR_LISTING
         WHERE tutor_listing_id = ?
           AND tutor_account_id = ?
           AND approval_status = 'Approved'
         LIMIT 1`,
        [listingId, tutorAccId]
    );

    return rows[0] || null;
}

async function insertMsg(studentAccId, tutorAccId, tutorListingId, text) {
    const [result] = await db.execute(
        `INSERT INTO MESSAGE
            (student_account_id, tutor_account_id, tutor_listing_id, message_text)
         VALUES (?, ?, ?, ?)`,
        [studentAccId, tutorAccId, tutorListingId || null, text]
    );

    return result.insertId;
}

async function findMsgsForAcc(accId) {
    const [rows] = await db.execute(
        `SELECT
            m.message_id,
            m.student_account_id,
            m.tutor_account_id,
            m.tutor_listing_id,
            m.message_text,
            m.message_date,
            m.reply_text,
            m.reply_date,
            student.name AS student_name,
            tutor.name AS tutor_name,
            tl.title AS listing_title
         FROM MESSAGE m
         JOIN ACCOUNT student
           ON student.account_id = m.student_account_id
         JOIN ACCOUNT tutor
           ON tutor.account_id = m.tutor_account_id
         LEFT JOIN TUTOR_LISTING tl
           ON tl.tutor_listing_id = m.tutor_listing_id
         WHERE m.student_account_id = ?
            OR m.tutor_account_id = ?
         ORDER BY m.message_date DESC`,
        [accId, accId]
    );

    return rows;
}

async function findMsgById(msgId) {
    const [rows] = await db.execute(
        `SELECT *
         FROM MESSAGE
         WHERE message_id = ?
         LIMIT 1`,
        [msgId]
    );

    return rows[0] || null;
}

async function addTutorReply(msgId, tutorAccId, text) {
    const [result] = await db.execute(
        `UPDATE MESSAGE
         SET reply_text = ?,
             reply_date = CURRENT_TIMESTAMP
         WHERE message_id = ?
           AND tutor_account_id = ?
           AND reply_text IS NULL`,
        [text, msgId, tutorAccId]
    );

    return result.affectedRows;
}

async function removeMsg(msgId, accId) {
    const [result] = await db.execute(
        `DELETE FROM MESSAGE
            WHERE message_id = ?
            AND (
                student_account_id = ?
                OR tutor_account_id = ?
            )
        `,
        [msgId, accId, accId]
    );

    return result.affectedRows > 0;
}

module.exports = {
    findApprovedTutor,
    findApprovedListing,
    insertMsg,
    findMsgsForAcc,
    findMsgById,
    addTutorReply,
    removeMsg
};