
async function updateGameStats(accountId, apptId) {

    const sessionCheckpoints = [
        { level: 1, threshold: 5 },
        { level: 2, threshold: 10 },
        { level: 3, threshold: 15 },
        { level: 4, threshold: 20 },
        { level: 5, threshold: 25 },
        { level: 6, threshold: 30 }
    ];

    const timeCheckpoints = [
        { level: 1, threshold: 1 },
        { level: 2, threshold: 2 },
        { level: 3, threshold: 5 },
        { level: 4, threshold: 10 },
        { level: 5, threshold: 15 },
        { level: 6, threshold: 20 }
    ];

    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        // 1. Find and lock the appointment
        const [appointments] = await connection.execute(
            `SELECT *
             FROM APPOINTMENT
             WHERE appointment_id = ?
             FOR UPDATE`,
            [apptId]
        );

        if (appointments.length === 0) {
            throw new Error("Appointment not found.");
        }

        const appt = appointments[0];

        // 2. Verify appointment is completed
        if (appt.appointment_status !== "Completed") {
            throw new Error("Appointment is not completed.");
        }

        // 3. Verify tutor authorization
        if (Number(appt.tutor_account_id) !== Number(accountId)) {
            throw new Error(
                "You are not authorized to update these statistics."
            );
        }

        const studentId = appt.student_account_id;

        // 4. Lock student account
        const [students] = await connection.execute(
            `SELECT account_id
             FROM ACCOUNT
             WHERE account_id = ?
             AND account_status = 'Active'
             FOR UPDATE`,
            [studentId]
        );

        if (students.length === 0) {
            throw new Error("Student account not found.");
        }

        // 5. Calculate statistics from completed appointments
        const [stats] = await connection.execute(
            `SELECT
                COUNT(*) AS num_sessions,
                COALESCE(SUM(session_length), 0) / 60 AS num_hour
             FROM APPOINTMENT
             WHERE student_account_id = ?
             AND appointment_status = 'Completed'`,
            [studentId]
        );

        const numSessions = Number(stats[0].num_sessions);
        const numHours = Number(stats[0].num_hour);

        // 6. Calculate session level
        let sessionLevel = 0;

        for (const checkpoint of sessionCheckpoints) {
            if (numSessions >= checkpoint.threshold) {
                sessionLevel = checkpoint.level;
            }
        }

        // 7. Calculate time level
        let timeLevel = 0;

        for (const checkpoint of timeCheckpoints) {
            if (numHours >= checkpoint.threshold) {
                timeLevel = checkpoint.level;
            }
        }

        // 8. Update student account statistics
        await connection.execute(
            `UPDATE ACCOUNT
             SET num_sessions = ?,
                 num_hour = ?,
                 session_lvl = ?,
                 time_lvl = ?
             WHERE account_id = ?`,
            [
                numSessions,
                numHours,
                sessionLevel,
                timeLevel,
                studentId
            ]
        );

        await connection.commit();

        return {
            num_sessions: numSessions,
            num_hour: numHours,
            session_lvl: sessionLevel,
            time_lvl: timeLevel,
            alreadyCounted: false
        };

    } catch (error) {
        await connection.rollback();
        throw error;

    } finally {
        connection.release();
    }
}



module.exports = {
    registerAccount,
    findAccountProfile,
    findAccountProfilePicture,
    updateMyAccountProfile,
    getProfileOptions,
    updateGameStats,
    getStatistics
};
