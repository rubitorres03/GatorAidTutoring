// Tutoring sessions (APPOINTMENT rows) for the dashboards.
// Reads and writes the in-memory mock tables in data/mockDb.js; when the
// backend is ready only these function bodies change.
//
// Status flow: a listing request starts Requested, the tutor
// confirms it (Confirmed) or declines it (Cancelled), and a Confirmed
// session becomes Completed after it takes place. Either side can cancel a
// Requested or Confirmed session.

import {
    APPOINTMENT,
    BLOCKED_DATE,
    REVIEW,
    TUTOR_LISTING,
    courseWithCode,
    findAccount,
} from "../data/mockDb";
import { addMinutes, formatTime, parseDate, toMinutes } from "../utils/formatDateTime";
import { getCurrentAccountId } from "./currentAccount";
import { fakeNetworkDelay } from "./fakeNetwork";

// Adds the names and listing details the session cards show
function withDetails(appointment) {
    const listing = TUTOR_LISTING.find((row) => row.tutor_listing_id === appointment.tutor_listing_id);
    const review = REVIEW.find((row) => row.appointment_id === appointment.appointment_id);

    return {
        ...appointment,
        end_time: addMinutes(appointment.appointment_time, appointment.session_length),
        student_name: findAccount(appointment.student_account_id)?.name || "Unknown student",
        tutor_name: findAccount(appointment.tutor_account_id)?.name || "Unknown tutor",
        listing_title: listing?.title || null,                       // null = direct session
        course: listing?.course_id ? courseWithCode(listing.course_id) : null,
        has_review: Boolean(review),
    };
}

function byDateTime(a, b) {
    return (a.appointment_date + a.appointment_time).localeCompare(b.appointment_date + b.appointment_time);
}

// True once the session's end time has passed
export function hasSessionEnded(appointment, now = new Date()) {
    const end = parseDate(appointment.appointment_date);
    end.setMinutes(toMinutes(appointment.appointment_time) + appointment.session_length);
    return end <= now;
}

// Sessions the logged-in account teaches, oldest first
// Later: GET /api/me/tutor-appointments [-]
export async function getTutorAppointments() {
    await fakeNetworkDelay();
    const accountId = getCurrentAccountId();
    return APPOINTMENT.filter((row) => row.tutor_account_id === accountId).sort(byDateTime).map(withDetails);
}

// Sessions the logged-in account booked as a student, oldest first
// Later: GET /api/me/student-appointments [X]
export async function getStudentAppointments() {
    await fakeNetworkDelay();
    const accountId = getCurrentAccountId();
    return APPOINTMENT.filter((row) => row.student_account_id === accountId).sort(byDateTime).map(withDetails);
}

function findOwnAppointment(appointmentId, side) {
    const appointment = APPOINTMENT.find((row) => row.appointment_id === appointmentId);
    const accountId = getCurrentAccountId();

    const isTutor = appointment?.tutor_account_id === accountId;
    const isStudent = appointment?.student_account_id === accountId;
    const allowed = side === "tutor" ? isTutor : side === "student" ? isStudent : isTutor || isStudent;

    if (!appointment || !allowed) {
        throw new Error("That session could not be found.");
    }

    return appointment;
}

// Two sessions overlap when each one starts before the other ends
function overlaps(a, b) {
    if (a.appointment_date !== b.appointment_date) {
        return false;
    }

    const aStart = toMinutes(a.appointment_time);
    const bStart = toMinutes(b.appointment_time);
    return aStart < bStart + b.session_length && bStart < aStart + a.session_length;
}

// Student requests a tutoring session.
// Later: POST /api/appointments [x]
export async function requestAppointment({
    tutorListingId,
    appointmentDate,
    appointmentTime,
    sessionLength,
}) {
    await fakeNetworkDelay();

    const studentAccountId = getCurrentAccountId();

    const listing = TUTOR_LISTING.find(
        (row) => row.tutor_listing_id === tutorListingId
    );

    if (!listing) {
        throw new Error("Tutoring listing could not be found.");
    }

    if (!appointmentDate || !appointmentTime || !sessionLength) {
        throw new Error("Please provide a date, time, and session length.");
    }

    if (sessionLength <= 0) {
        throw new Error("Session length must be greater than zero.");
    }

    if (listing.tutor_account_id === studentAccountId) {
        throw new Error("You cannot book your own tutoring session.");
    }

    const appointment = {
        appointment_id: crypto.randomUUID(),
        tutor_listing_id: listing.tutor_listing_id,
        tutor_account_id: listing.tutor_account_id,
        student_account_id: studentAccountId,
        appointment_date: appointmentDate,
        appointment_time: appointmentTime,
        session_length: sessionLength,
        appointment_status: "Requested",
    };

    APPOINTMENT.push(appointment);

    return withDetails(appointment);
}

// Tutor accepts a request. Rejected if it would overlap another of
// the tutor's Confirmed sessions or falls on a blocked date.
// Later: POST /api/appointments/:id/confirm [-]
export async function confirmAppointment(appointmentId) {
    await fakeNetworkDelay();
    const appointment = findOwnAppointment(appointmentId, "tutor");

    if (appointment.appointment_status !== "Requested") {
        throw new Error("Only requested sessions can be accepted.");
    }

    const blocked = BLOCKED_DATE.find((row) => row.blocked_date === appointment.appointment_date);
    if (blocked) {
        throw new Error(`No sessions can happen on this date (${blocked.reason}).`);
    }

    const conflict = APPOINTMENT.find(
        (other) =>
            other.appointment_id !== appointment.appointment_id &&
            other.tutor_account_id === appointment.tutor_account_id &&
            other.appointment_status === "Confirmed" &&
            overlaps(appointment, other)
    );

    if (conflict) {
        const other = withDetails(conflict);
        throw new Error(
            `This overlaps your confirmed session with ${other.student_name}, ${formatTime(other.appointment_time)}–${formatTime(other.end_time)}. Decline it or cancel the other session first.`
        );
    }

    appointment.appointment_status = "Confirmed";
    return withDetails(appointment);
}

// Tutor turns down a request
// Later: POST /api/appointments/:id/decline [-]
export async function declineAppointment(appointmentId) {
    await fakeNetworkDelay();
    const appointment = findOwnAppointment(appointmentId, "tutor");

    if (appointment.appointment_status !== "Requested") {
        throw new Error("Only requested sessions can be declined.");
    }

    appointment.appointment_status = "Cancelled";
    return withDetails(appointment);
}

// Student or tutor cancels a requested or confirmed session
// Later: POST /api/appointments/:id/cancel [-]
export async function cancelAppointment(appointmentId) {
    await fakeNetworkDelay();
    const appointment = findOwnAppointment(appointmentId, "either");

    if (!["Requested", "Confirmed"].includes(appointment.appointment_status)) {
        throw new Error("Only requested or confirmed sessions can be cancelled.");
    }

    appointment.appointment_status = "Cancelled";
    return withDetails(appointment);
}

// Tutor marks a confirmed session as completed after it ends
// Later: POST /api/appointments/:id/complete [-]
export async function completeAppointment(appointmentId) {
    await fakeNetworkDelay();
    const appointment = findOwnAppointment(appointmentId, "tutor");

    if (appointment.appointment_status !== "Confirmed") {
        throw new Error("Only confirmed sessions can be marked completed.");
    }
    if (!hasSessionEnded(appointment)) {
        throw new Error("You can mark this session completed after it ends.");
    }

    appointment.appointment_status = "Completed";
    return withDetails(appointment);
}

// One appointment with details, if the logged-in account is its student.
// Used by the rating page.
export async function getMyStudentAppointment(appointmentId) {
    await fakeNetworkDelay(200);
    const appointment = APPOINTMENT.find((row) => row.appointment_id === appointmentId);

    if (!appointment || appointment.student_account_id !== getCurrentAccountId()) {
        return null;
    }

    return withDetails(appointment);
}
