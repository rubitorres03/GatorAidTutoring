// Reviews (REVIEW rows): a student rates a tutor once per Completed session.
// Reads and writes the in-memory mock tables in data/mockDb.js; when the
// backend is ready only these function bodies change.

export const REVIEW_TEXT_MAX = 600; // REVIEW.review_text is VARCHAR(600)

// Why a session can't be reviewed, or "" if it can
export function reviewProblem(appointment) {
    if (!appointment) {
        return "This session could not be found.";
    }
    if (appointment.appointment_status !== "Completed") {
        return "You can rate a tutor after the session is marked completed.";
    }
    if (appointment.has_review) {
        return "You already reviewed this session."
    }
    return "";
}

// Saves a review for one of the logged-in student's Completed sessions.
// New reviews start Pending until an administrator approves them.
// Later: POST /api/appointments/:id/review
export async function submitReview(appointmentId, rating, text) {
    const response = await fetch(`/api/reviews/appointments/${appointmentId}`,
    {
        method: "POST",
        credentials: "include",
        headers: {"Content-Type": "application/json",},
        body: JSON.stringify({
            rating: rating,
            reviewText: text.trim(),
        }),
    }
);

const data = await response.json();

if (!response.ok) {
    throw new Error(data.error || "Failed to submit review.");
}
    return data;
}

// retrieve approved reviews for a tutor
export async function getTutorReviews(tutorAccountId) {
    const response = await fetch(`/api/reviews/tutors/${tutorAccountId}`);

    const data = await response.json;

    if (!response.ok) {
        throw new Error(data.error || "Failed to load tutor reviews.");
    }
    return data;
}
