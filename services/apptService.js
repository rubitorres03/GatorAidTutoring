const { findMyStudentAppt} = require("../repositories/apptRepository");

function errorWithStatus(msg, status) {
    const error = new Error(msg);
    error.status = status;
    return error;
}

async function getMyStudentAppt(accId, apptId) {
    const numApptId = Number(apptId);

    // check id is a valid number
    if(!Number.isSafeInteger(numApptId) || numApptId < 1) {
        throw errorWithStatus("Invalid appointment ID.", 400);
    }

    const appt = await findMyStudentAppt(accId, numApptId);

    // no appt w that id found in db
    if(!appt) {
        throw errorWithStatus("Appointment not found.", 404);
    }

    return appt;
}

module.exports = {
    getMyStudentAppt,
};