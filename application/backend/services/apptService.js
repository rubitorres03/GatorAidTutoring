const { findMyStudentAppt, findMyStudentAppts, findRequestedTutorAppt, updateTutorApptStatus,
        findStudentApptForCancel, findTutorApptForCancel, cancelStudentAppt, cancelTutorAppt }
    = require("../repositories/apptRepository");

function errorWithStatus(msg, status) {
    const error = new Error(msg);
    error.status = status;
    return error;
}

function validId(value) {
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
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

async function updateTutorApptStatusService(tutorAccId, apptId, newStatus) {
    const validTutorId = validId(tutorAccId);
    const validApptId = validId(apptId);

    // check tutor and appt id are valid
    if(!validTutorId || !validApptId) {
        throw errorWithStatus("Invalid appointment ID.", 400);
    }

    const appt = await findRequestedTutorAppt(validApptId, validTutorId);

    // not in db or query fail
    if(!appt) {
        throw errorWithStatus("Appointment not found.", 404);
    }

    // appt not "requested" status
    if(appt.appointment_status !== "Requested") {
        throw errorWithStatus("Only requested appointments can be confirmed or declined.", 409);
    }

    // ok, proceed :)
    await updateTutorApptStatus(validApptId, validTutorId, newStatus);

    return {
        ...appt,
        appointment_status: newStatus
    };
}

async function confirmTutorAppt(tutorAccId, apptId) {
    return updateTutorApptStatusService(tutorAccId, apptId, "Confirmed");
}

async function declineTutorAppt(tutorAccId, apptId) {
    return updateTutorApptStatusService(tutorAccId, apptId, "Cancelled");
}

async function cancelApptAsStudent(studentAccId, apptId) {
    const validStudentId = validId(studentAccId);
    const validApptId = validId(apptId);

    // check student and appt id are valid
    if(!validStudentId || !validApptId) {
        throw errorWithStatus("Invalid appointment ID.", 400);
    }

    const appt = await findStudentApptForCancel(validApptId, validStudentId);

    // not in db or query fail
    if(!appt) {
        throw errorWithStatus("Appointment not found.", 404);
    }

    // check appt has status "Requested" or "Confirmed"
    if(!["Requested", "Confirmed"].includes(
        appt.appointment_status
    )) {
        throw errorWithStatus("Only requested or confirmed appointments can be cancelled.", 409);
    }

    // ok, proceed :)
    await cancelStudentAppt(validApptId, validStudentId);

    return {
        ...appt,
        appointment_status: "Cancelled"
    };
}

async function cancelApptAsTutor(tutorAccountId, apptId) {
    const validTutorId = validId(tutorAccountId);
    const validApptId = validId(apptId);

    // check tutor and appt id are valid
    if(!validTutorId || !validApptId) {
        throw errorWithStatus("Invalid appointment ID.", 400);
    }

    const appt = await findTutorApptForCancel(validApptId, validTutorId);

    // not in db or query fail
    if(!appt) {
        throw errorWithStatus("Appointment not found.", 404);
    }

    // check appt has status "Confirmed"
    if(appt.appointment_status !== "Confirmed") {
        throw errorWithStatus("Only confirmed appointments can be cancelled by a tutor.", 409);
    }

    // ok, proceed :)
    await cancelTutorAppt(validApptId, validTutorId);

    return {
        ...appt,
        appointment_status: "Cancelled"
    };
}

module.exports = {
    getMyStudentAppt,
    getMyStudentAppts,
    confirmTutorAppt,
    declineTutorAppt, 
    cancelApptAsStudent,
    cancelApptAsTutor
};
