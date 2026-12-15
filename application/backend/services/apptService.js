
const {
    findMyStudentAppt,
    createAppointment,
} = require("../repositories/apptRepository");

function errorWithStatus(msg, status) {
    const error = new Error(msg);
    error.status = status;
    return error;
}

// Get one appointment belonging to a student
async function getMyStudentAppt(accId, apptId) {
    const numApptId = Number(apptId);

    if (!Number.isSafeInteger(numApptId) || numApptId < 1) {
        throw errorWithStatus("Invalid appointment ID.", 400);
    }

    const appt = await findMyStudentAppt(accId, numApptId);

    if (!appt) {
        throw errorWithStatus("Appointment not found.", 404);
    }

    return appt;
}

//Get one appointment belonging to a tutor
async function getMyTutorAppt(accId, apptId) {
    const numApptId = Number(apptId);

    if(!Number.isSafeInteger(numApptId) || numApptId < 1) {
        throw errorWithStatus("Invalid appointment ID.", 400);
    }

    const appt = await findMyTutorAppt(accId, numApptId);

    if (!appt) {
        throw errorWithStatus("Appointment not found.", 404);
    }

    return appt;
}

// Student requests a tutoring appointment
async function bookAppt(accId, {
    tutorListingId,
    appointmentDate,
    appointmentTime,
    sessionLength,
} = {}) {

    const listingId = Number(tutorListingId);

    const appt = await createAppointment(accId, {
        tutorListingId: listingId,
        appointmentDate,
        appointmentTime,
        sessionLength,
    });

    return appt;
}

// Tutor confirms the appointment
async function confirmAppt(accId, apptId) {

    const appt = await findMyTutorAppt(accId, apptId);

    if (!appt) {
        throw new Error('Appointment not found.');
    }

    await db.execute(
        `UPDATE APPOINTMENT
         SET appointment_status = ?
         WHERE appointment_id = ?
           AND tutor_account_id = ?`,
        ['Confirmed', apptId, accId]
    );

    return {
        ...appt,
        appointment_status: 'Confirmed'
    };
}

// Tutor decline appointment request
async function declineAppt(accId, apptId) {

    const appt = await findMyTutorAppt(accId, apptId);

    if (!appt) {
        throw new Error('Appointment not found.');
    }

    await db.executesd(
        `DELETE FROM APPOINTMENT
         WHERE appointment_id = ?
           AND tutor_account_id = ?`,
        [apptId, accId]
    );

    if (result.affectedRows === 0) {
        throw new Error('Appointment not found.');
    }

    return { message: 'Appointment declined & deleted successfully.' };
}

async function completeAppt(accId, apptId){
     const appt = await findMyTutorAppt(accId, apptId);

    if (!appt) {
        throw new Error('Appointment not found.');
    }

    await db.execute(
        `UPDATE APPOINTMENT
         SET appointment_status = ?
         WHERE appointment_id = ?
           AND tutor_account_id = ?`,
        ['Completed', apptId, accId]
    );

    return {
        ...appt,
        appointment_status: 'Confirmed'
    };
}

async function cancelAppt(accId, apptId){
     const appt = await findMyTutorAppt(accId, apptId);

    if (!appt) {
        throw new Error('Appointment not found.');
    }

    await db.execute(
        `UPDATE APPOINTMENT
         SET appointment_status = ?
         WHERE appointment_id = ?
           AND tutor_account_id = ?`,
        ['Cancelled', apptId, accId]
    );

    return {
        ...appt,
        appointment_status: 'Confirmed'
    };
}


// Tutor marks appointment as complete
module.exports = {
    getMyStudentAppt,
    getMyTutorAppt,
    bookAppt,
    confirmAppt,
    declineAppt,
    completeAppt,
    cancelAppt
};
