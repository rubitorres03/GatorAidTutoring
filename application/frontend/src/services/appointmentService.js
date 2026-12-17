// Tutoring sessions (APPOINTMENT rows) for the dashboards, the listing
// details page and the Rate Tutor page. Every function calls the backend
// including listing availability and appointment requests.
//
// Status flow: a listing request starts Requested, the tutor
// confirms it (Confirmed) or declines it (Cancelled), and a Confirmed
// session becomes Completed after it takes place. A student can cancel
// their own Requested or Confirmed appointment; a tutor can decline a
// Requested or Confirmed student, or cancel the whole session.

import { parseDate, toMinutes } from "../utils/formatDateTime";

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

    await updateStatistics(appointmentId);
    
    return data;
}

export async function updateStatistics(appointmentId) {
    const update = await fetch(
        `/api/accounts/${appointmentId}/update-stats`,
        {
            method: "PUT",
            credentials: "include"
        }
    );

    const data = await update.json();

    if (!update.ok) {
        throw new Error(
            data.error || "Unable to update student statistics."
        );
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

// Retrieves actual upcoming sessions for a tutoring listing.
export async function getListingSessions(listingId) {
    const response = await fetch(`/api/listings/${encodeURIComponent(listingId)}/sessions`, { credentials: "include" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Unable to load sessions.");
    return data;
}

// request an appt as a student 
// using POST /api/me/appointments
export async function requestAppointment(requestData) {
    const response = await fetch("/api/me/appointments", {
        method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestData),
    });
    const data = await response.json();
    if (!response.ok) {
        const error = new Error(data.error || "Unable to request this session.");
        error.status = response.status;
        error.conflicts = data.conflicts;
        throw error;
    }
    return data;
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
