const { findMyStudentAppt, findMyStudentAppts, findRequestedTutorAppt, updateTutorApptStatus,
        findStudentApptForCancel, findTutorAppt, cancelStudentAppt, findTutorApptForSessionCancel,
        cancelTutorAppt, cancelListingSessionAppts, cancelStartedRequestedTutorAppts,
        findMyTutorAppts, completeTutorAppt, createAppointment }
    = require("../repositories/apptRepository");
const { lockListingScheduleRows, applyDateRemoval }
    = require("../repositories/listingScheduleRepository");
const { runAsTransaction } = require("../repositories/runAsTransaction");
const { occursOn, planDateRemoval } = require("./sessionSchedule");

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

// Moves one of the tutor's appointments to newStatus. fromStatuses lists the
// statuses it may have before the change; refusalMessage is sent when it
// has another one.
async function updateTutorApptStatusService(tutorAccId, apptId, newStatus, fromStatuses, refusalMessage) {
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

    if(!fromStatuses.includes(appt.appointment_status)) {
        throw errorWithStatus(refusalMessage, 409);
    }

    // ok, proceed :)
    await updateTutorApptStatus(validApptId, validTutorId, newStatus, fromStatuses);

    return {
        ...appt,
        appointment_status: newStatus
    };
}

async function confirmTutorAppt(tutorAccId, apptId) {
    return updateTutorApptStatusService(
        tutorAccId, apptId, "Confirmed", ["Requested"],
        "Only requested appointments can be confirmed."
    );
}

// A tutor declines a student waiting in the queue, or one already
// confirmed. Declining a confirmed student reopens the spot, so the tutor
// can accept someone else from the queue.
async function declineTutorAppt(tutorAccId, apptId) {
    return updateTutorApptStatusService(
        tutorAccId, apptId, "Cancelled", ["Requested", "Confirmed"],
        "Only requested or confirmed appointments can be declined."
    );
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

// A tutor cancels a whole session, named by any of its Requested or
// Confirmed appointments, whether or not a student is confirmed.
//   Listing session: the session's date is taken out of the listing's
//   schedule, so it is no longer offered, and every Requested or Confirmed
//   appointment in it becomes Cancelled. Both happen in one transaction.
//   Direct session (no listing): there is no schedule to change, so only
//   that appointment becomes Cancelled.
async function cancelApptAsTutor(tutorAccountId, apptId) {
    const validTutorId = validId(tutorAccountId);
    const validApptId = validId(apptId);

    // check tutor and appt id are valid
    if(!validTutorId || !validApptId) {
        throw errorWithStatus("Invalid appointment ID.", 400);
    }

    const appt = await findTutorApptForSessionCancel(validApptId, validTutorId);

    // not in db or query fail
    if(!appt) {
        throw errorWithStatus("Appointment not found.", 404);
    }

    if(!["Requested", "Confirmed"].includes(appt.appointment_status)) {
        throw errorWithStatus("Only a session with a requested or confirmed appointment can be cancelled.", 409);
    }

    if(appt.tutor_listing_id === null) {
        const cancelled = await cancelTutorAppt(validApptId, validTutorId);
        return { ...appt, appointment_status: "Cancelled", cancelled_appointments: cancelled };
    }

    const date = appt.appointment_date;
    const time = appt.appointment_time;

    const cancelled = await runAsTransaction(async (connection) => {
        const rows = await lockListingScheduleRows(connection, validTutorId, appt.tutor_listing_id, time);

        // Normally one row produces this session. None does when the
        // schedule was already changed; the appointments are still cancelled.
        for (const row of rows.filter((candidate) => occursOn(candidate, date))) {
            await applyDateRemoval(connection, row, planDateRemoval(row, date));
        }

        return cancelListingSessionAppts(connection, validTutorId, appt.tutor_listing_id, date, time);
    });

    return { ...appt, appointment_status: "Cancelled", cancelled_appointments: cancelled };
}

async function getMyTutorAppts(tutorAccId) {
    const validTutorId = validId(tutorAccId);

    // check tutor id is valid
    if(!validTutorId) {
        throw errorWithStatus("Invalid tutor account ID.", 400);
    }

    // db maintenance: requested appts are automatically set to cancelled once they start
    await cancelStartedRequestedTutorAppts(validTutorId);

    const appts = await findMyTutorAppts(validTutorId);

    return appts.map(withDetails);
}

async function completeTutorApptService(tutorAccId, apptId) {
    const validTutorId = validId(tutorAccId);
    const validApptId = validId(apptId);

    // check tutor and appt id are valid
    if(!validTutorId || !validApptId) {
        throw errorWithStatus("Invalid appointment ID.", 400);
    }

    // db maintenance: requested appts are automatically set to cancelled once they start
    await cancelStartedRequestedTutorAppts(validTutorId);

    const appt = await findTutorAppt(validApptId, validTutorId);

    // not in db or query fail
    if(!appt) {
        throw errorWithStatus("Appointment not found.", 404);
    }

    // check appt status is "Confirmed"
    if(appt.appointment_status !== "Confirmed") {
        throw errorWithStatus("Only confirmed appointments can be completed.", 409);
    }

    // check appt start time makes sense before setting to "Completed"
    const apptStart = new Date(`${appt.appointment_date}T${appt.appointment_time}`);
    if(apptStart > new Date()) {
        throw errorWithStatus("An appointment cannot be completed before it starts.", 409);
    }

    // ok, proceed :)
    await completeTutorAppt(validTutorId, validApptId);

    return {
        ...appt,
        appointment_status: "Completed"
    };
}

// Student requests a tutoring appointment. The tutor and session length
// come from the listing, not the request.
async function bookAppt(accId, {
    tutor_listing_id,
    appointment_date,
    appointment_time,
} = {}) {
    const listingId = validId(tutor_listing_id);

    if (!listingId) {
        throw errorWithStatus("Invalid listing ID.", 400);
    }

    // YYYY-MM-DD that is a real calendar date (2026-02-30 is refused)
    const parsedDate = typeof appointment_date === "string"
        && /^\d{4}-\d{2}-\d{2}$/.test(appointment_date)
        ? new Date(`${appointment_date}T00:00:00Z`)
        : null;
    const isDate = parsedDate !== null
        && !Number.isNaN(parsedDate.getTime())
        && parsedDate.toISOString().startsWith(appointment_date);
    if (!isDate) {
        throw errorWithStatus("Appointment date must be YYYY-MM-DD.", 400);
    }

    if (typeof appointment_time !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(appointment_time)) {
        throw errorWithStatus("Appointment time must be HH:MM.", 400);
    }

    const appt = await createAppointment(accId, {
        tutorListingId: listingId,
        appointmentDate: appointment_date,
        appointmentTime: appointment_time,
    });

    return withDetails(appt);
}

module.exports = {
    bookAppt,
    getMyStudentAppt,
    getMyStudentAppts,
    confirmTutorAppt,
    declineTutorAppt, 
    cancelApptAsStudent,
    cancelApptAsTutor,
    getMyTutorAppts,
    completeTutorApptService
};
