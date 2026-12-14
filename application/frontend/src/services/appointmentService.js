// Tutoring sessions (APPOINTMENT rows) for the dashboards.
// A student's own sessions come from the backend. The tutor's sessions and
// the session actions (accept, decline, cancel, complete) still read and
// write the in-memory mock tables in data/mockDb.js; when the backend is
// ready only these function bodies change.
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
// Later: GET /api/me/tutor-appointments
export async function getTutorAppointments() {
    await fakeNetworkDelay();
    const accountId = getCurrentAccountId();
    return APPOINTMENT.filter((row) => row.tutor_account_id === accountId).sort(byDateTime).map(withDetails);
}

// Sessions the logged-in account booked as a student, oldest first, from
// the backend. Each one has the same detail fields withDetails adds above.
export async function getStudentAppointments() {
    const response = await fetch("/api/me/appointments", {
        credentials: "include",
    });

    if (!response.ok) {
        throw new Error("Unable to load your sessions.");
    }

    return response.json();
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

// Tutor accepts a request. Rejected if it would overlap another of
// the tutor's Confirmed sessions or falls on a blocked date.
// Later: POST /api/appointments/:id/confirm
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
// Later: POST /api/appointments/:id/decline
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
// Later: POST /api/appointments/:id/cancel
export async function cancelAppointment(appointmentId) {
    await fakeNetworkDelay();
    const appointment = findOwnAppointment(appointmentId, "either");

    if (!["Requested", "Confirmed"].includes(appointment.appointment_status)) {
        throw new Error("Only requested or confirmed sessions can be cancelled.");
    }

    appointment.appointment_status = "Cancelled";
    return withDetails(appointment);
}

//student cancels their own tutoring appointment
export async function cancelStudentAppointment (appointmentId) {
    const response = await fetch (
        `/api/me/appointments/${appointmentId}/cancel`,
        {
            method: "POST",
            credentials: "include",
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || "Unable to cancel this session.");
    }

    return data;

}

// Tutor marks a confirmed session as completed after it ends
// Later: POST /api/appointments/:id/complete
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

// One appointment with details from the backend, if the logged-in account
// is its student. Used by the rating page. Null when the session doesn't
// exist or belongs to someone else (400 or 404); other failures throw.
export async function getMyStudentAppointment(appointmentId) {
    const response = await fetch(`/api/me/appointments/${appointmentId}`,
        {
            method: "GET",
            credentials: "include",
        }
    );

    if(response.status === 404 || response.status === 400) {
        return null;
    }

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || "Failed to load appointment.");
    }
    return data;
}

// Retrieves upcoming sessions for a tutoring listing.
// Temporary mock data until GET /api/listings/:id/sessions is ready.
export async function getListingSessions(listingId) {
    await fakeNetworkDelay();

    return [
        {
            tutor_listing_id: Number(listingId),
            session_date: "2026-12-23",
            session_time: "18:00",
            end_time: "19:00",
            queue_count: 3,
            is_booked: false,
            is_full: false,
            my_status: null,
        },
        {
            tutor_listing_id: Number(listingId),
            session_date: "2026-12-30",
            session_time: "18:00",
            end_time: "19:00",
            queue_count: 5,
            is_booked: true,
            is_full: false,
            my_status: null,
        },
        {
            tutor_listing_id: Number(listingId),
            session_date: "2027-01-06",
            session_time: "18:00",
            end_time: "19:00",
            queue_count: 10,
            is_booked: false,
            is_full: true,
            my_status: null,
        },
        {
            tutor_listing_id: Number(listingId),
            session_date: "2027-01-13",
            session_time: "18:00",
            end_time: "19:00",
            queue_count: 2,
            is_booked: false,
            is_full: false,
            my_status: "Requested",
        },
    ];
}

// Request a tutoring session.
// Temporary mock response until POST /api/me/appointments is ready.
export async function requestAppointment(requestData) {
    await fakeNetworkDelay();

    // Simulate an overlapping appointment for testing.
    if (!requestData.allow_overlap) {
        const error = new Error(
            "This session overlaps with an existing appointment."
        );

        error.status = 409;

        error.conflicts = [
            {
                appointment_id: 99,
                listing_title: "Calculus I",
                appointment_date: requestData.appointment_date,
                appointment_time: "18:00",
                end_time: "19:00",
                appointment_status: "Confirmed",
            }
        ];

        throw error;
    }

    return {
        appointment_id: Date.now(),
        student_account_id: getCurrentAccountId(),
        tutor_listing_id: requestData.tutor_listing_id,
        appointment_date: requestData.appointment_date,
        appointment_time: requestData.appointment_time,
        appointment_status: "Requested",
    };
}
