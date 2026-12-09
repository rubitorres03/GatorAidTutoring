const db = require("../db");
const { runAsTransaction } = require("./runAsTransaction");
const { lockApprovedTutorProfile } = require("./tutorProfileRepository");

// A tutor's general availability is the AVAILABILITY rows with no listing
// (tutor_listing_id IS NULL). Rows that belong to a listing are that
// listing's own schedule and are never read or changed here.
//
// Dates leave the database as MM/DD/YYYY text and times as HH:MM, so the
// API never sends JavaScript Date objects, which would shift with the
// server's time zone.
const SELECT_GENERAL_AVAILABILITY = `
    SELECT availability_id,
           DATE_FORMAT(start_date, '%m/%d/%Y') AS start_date,
           TIME_FORMAT(start_time, '%H:%i') AS start_time,
           TIME_FORMAT(end_time, '%H:%i') AS end_time,
           recurrence,
           DATE_FORMAT(end_date, '%m/%d/%Y') AS end_date
    FROM AVAILABILITY
    WHERE tutor_account_id = ? AND tutor_listing_id IS NULL`;

// Earliest date first, then earliest time.
const ORDER_GENERAL_AVAILABILITY = `
    ORDER BY AVAILABILITY.start_date, AVAILABILITY.start_time, availability_id`;

// Every general availability row of a tutor, past ones included.
async function findGeneralAvailability(accountId, connection = db) {
    const [rows] = await connection.execute(
        SELECT_GENERAL_AVAILABILITY + ORDER_GENERAL_AVAILABILITY,
        [accountId]
    );

    return rows;
}

// The general availability rows that still have a date today or later: a
// one-time row whose date has not passed, or a repeating row whose end date
// has not passed (or that has no end date).
async function findUpcomingGeneralAvailability(accountId) {
    const [rows] = await db.execute(
        SELECT_GENERAL_AVAILABILITY + `
          AND ((recurrence = 'Once' AND AVAILABILITY.start_date >= CURDATE())
            OR (recurrence <> 'Once'
                AND (AVAILABILITY.end_date IS NULL OR AVAILABILITY.end_date >= CURDATE())))`
        + ORDER_GENERAL_AVAILABILITY,
        [accountId]
    );

    return rows;
}

// Replaces all of a tutor's general availability with the given rows, whose
// dates are YYYY-MM-DD and times HH:MM. Only an Approved tutor profile may
// do this (see lockApprovedTutorProfile). Returns the saved rows.
async function replaceGeneralAvailability(accountId, slots) {
    return runAsTransaction(async (connection) => {
        await lockApprovedTutorProfile(
            connection,
            accountId,
            "Your tutor profile must be approved before managing availability."
        );

        await connection.execute(
            `DELETE FROM AVAILABILITY
             WHERE tutor_account_id = ? AND tutor_listing_id IS NULL`,
            [accountId]
        );

        if (slots.length) {
            await connection.query(
                `INSERT INTO AVAILABILITY
                 (tutor_account_id, tutor_listing_id, start_date, start_time,
                  end_time, recurrence, end_date)
                 VALUES ?`,
                [slots.map(slot => [
                    accountId,
                    null,
                    slot.start_date,
                    slot.start_time,
                    slot.end_time,
                    slot.recurrence,
                    slot.end_date,
                ])]
            );
        }

        return findGeneralAvailability(accountId, connection);
    });
}

// Whether the account has a tutor profile of any approval status.
async function hasTutorProfile(accountId) {
    const [rows] = await db.execute(
        "SELECT 1 FROM TUTOR_PROFILE WHERE account_id = ? LIMIT 1",
        [accountId]
    );

    return rows.length > 0;
}

module.exports = {
    findGeneralAvailability,
    findUpcomingGeneralAvailability,
    replaceGeneralAvailability,
    hasTutorProfile,
};
