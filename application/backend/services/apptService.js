const { findMyStudentAppt, findMyStudentAppts } = require("../repositories/apptRepository");

function errorWithStatus(msg, status) {
    const error = new Error(msg);
    error.status = status;
    return error;
}

// "14:30" + 60 minutes -> "15:30" (same day)
function addMinutes(time, minutes) {
    const [hours, mins] = time.split(":").map(Number);
    const total = hours * 60 + mins + minutes;
    const endHours = String(Math.floor(total / 60) % 24).padStart(2, "0");
    return `${endHours}:${String(total % 60).padStart(2, "0")}`;
}

// Shapes a session row the way the session cards read it: adds the end
// time, nests the course code (null for a direct session or a topic-only
// listing), and turns MySQL's 0/1 into a boolean.
function withDetails(row) {
    const { course_code, ...appt } = row;

    return {
        ...appt,
        end_time: addMinutes(appt.appointment_time, appt.session_length),
        course: course_code ? { code: course_code } : null,
        has_review: Boolean(appt.has_review),
    };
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

    return withDetails(appt);
}

async function getMyStudentAppts(accId) {
    const appts = await findMyStudentAppts(accId);
    return appts.map(withDetails);
}

module.exports = {
    getMyStudentAppt,
    getMyStudentAppts,
};
