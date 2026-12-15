// Tutoring sessions (APPOINTMENT rows) for the dashboards, the listing
// details page and the Rate Tutor page. Every function calls the backend
// except getListingSessions and requestAppointment, which return mock
// responses until their endpoints exist.
//
// Status flow: a listing request starts Requested, the tutor
// confirms it (Confirmed) or declines it (Cancelled), and a Confirmed
// session becomes Completed after it takes place. A student can cancel
// their own Requested or Confirmed appointment; a tutor can decline a
// Requested or Confirmed student, or cancel the whole session.

import { parseDate, toMinutes } from "../utils/formatDateTime";
import { getCurrentAccountId } from "./currentAccount";
import { fakeNetworkDelay } from "./fakeNetwork";

// True once the session's end time has passed
export function hasSessionEnded(appointment, now = new Date()) {
    const end = parseDate(appointment.appointment_date);
    end.setMinutes(toMinutes(appointment.appointment_time) + appointment.session_length);
    return end <= now;
}

// Sessions the logged-in account teaches, oldest first
// using GET /api/me/tutor-appointments
export async function getTutorAppointments() {
    const response = await fetch("/api/me/tutor-appointments", {
        method: "GET",
        credentials: "include",
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || "Unable to load tutor sessions.");
    }
    return data;
}

// Sessions the logged-in account booked as a student, oldest first, from
// the backend. Each one adds end_time, tutor_name, listing_title, course
// and has_review to the APPOINTMENT columns.
export async function getStudentAppointments() {
    const response = await fetch("/api/me/appointments", {
        credentials: "include",
    });

    if (!response.ok) {
        throw new Error("Unable to load your sessions.");
    }

    return response.json();
}

// Tutor accepts a Requested student
// using POST /api/me/tutor-appointments/:id/confirm
export async function confirmAppointment(appointmentId) {
    const response = await fetch(
        `/api/me/tutor-appointments/${appointmentId}/confirm`,
        {
            method: "POST",
            credentials: "include",
        }
    );
    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || "Unable to accept this session.");
    }

    return data;
}

// Tutor declines a Requested or Confirmed student. Declining a Confirmed
// student reopens the spot for someone else in the queue.
// using POST /api/me/tutor-appointments/:id/decline
export async function declineAppointment(appointmentId) {
    const response = await fetch(
        `/api/me/tutor-appointments/${appointmentId}/decline`,
        {
            method: "POST",
            credentials: "include",
        }
    );
    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.error || "Unable to decline this session.");
    }
    return data;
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
// using POST /api/me/tutor-appointments/:id/complete
export async function completeAppointment(appointmentId) {
    const response = await fetch(
        `/api/me/tutor-appointments/${appointmentId}/complete`,
        {
            method: "POST",
            credentials: "include",
        }
    );
    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || "Unable to complete this session.");
    }
    return data;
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

// Tutor cancels a whole session, whether or not a student is confirmed.
// appointmentId can be any Requested or Confirmed appointment in the
// session. The date is removed from the listing's schedule and every
// Requested or Confirmed appointment in it becomes Cancelled.
// using POST /api/me/tutor-appointments/:id/cancel-session
export async function cancelTutorSession(appointmentId) {
    const response = await fetch(
        `/api/me/tutor-appointments/${appointmentId}/cancel-session`,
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
