// A listing's own schedule: the AVAILABILITY rows whose tutor_listing_id is
// that listing. Each row is exactly one session long, so each date a row
// produces is one session. Every function takes the connection of an open
// transaction (see runAsTransaction).

// The listing's rows that start at the given HH:MM time, locked until the
// transaction ends so two cancellations cannot change the same row at once.
// Dates leave as YYYY-MM-DD text so the server's time zone cannot shift them.
async function lockListingScheduleRows(connection, tutorAccId, listingId, startTime) {
    const [rows] = await connection.execute(
        `SELECT availability_id,
                tutor_account_id,
                tutor_listing_id,
                DATE_FORMAT(start_date, '%Y-%m-%d') AS start_date,
                TIME_FORMAT(start_time, '%H:%i') AS start_time,
                TIME_FORMAT(end_time, '%H:%i') AS end_time,
                recurrence,
                DATE_FORMAT(end_date, '%Y-%m-%d') AS end_date
         FROM AVAILABILITY
         WHERE tutor_account_id = ?
           AND tutor_listing_id = ?
           AND TIME_FORMAT(start_time, '%H:%i') = ?
         FOR UPDATE`,
        [tutorAccId, listingId, startTime]
    );

    return rows;
}

// Applies a plan from planDateRemoval (services/sessionSchedule.js) to one
// row: deletes it, moves its start or end date, or splits it in two.
async function applyDateRemoval(connection, row, plan) {
    if (plan.action === "delete") {
        await connection.execute(
            "DELETE FROM AVAILABILITY WHERE availability_id = ?",
            [row.availability_id]
        );
        return;
    }

    if (plan.action === "update" && plan.start_date) {
        await connection.execute(
            "UPDATE AVAILABILITY SET start_date = ? WHERE availability_id = ?",
            [plan.start_date, row.availability_id]
        );
        return;
    }

    // "update" with an end date, or the first half of a "split"
    await connection.execute(
        "UPDATE AVAILABILITY SET end_date = ? WHERE availability_id = ?",
        [plan.end_date, row.availability_id]
    );

    if (plan.action === "split") {
        await connection.execute(
            `INSERT INTO AVAILABILITY
             (tutor_account_id, tutor_listing_id, start_date, start_time,
              end_time, recurrence, end_date)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [row.tutor_account_id, row.tutor_listing_id, plan.next.start_date,
             row.start_time, row.end_time, row.recurrence, plan.next.end_date]
        );
    }
}

module.exports = {
    lockListingScheduleRows,
    applyDateRemoval,
};
