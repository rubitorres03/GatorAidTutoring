// Reviews (REVIEW rows): a student rates a tutor once per Completed session (FR 10).
// Reads and writes the in-memory mock tables in data/mockDb.js; when the
// backend is ready only these function bodies change.

import { APPOINTMENT, REVIEW, nextId } from "../data/mockDb";
import { getCurrentAccountId } from "./currentAccount";
import { fakeNetworkDelay } from "./fakeNetwork";

export const REVIEW_TEXT_MAX = 600; // REVIEW.review_text is VARCHAR(600)

// Why a session can't be reviewed, or "" if it can
export function reviewProblem(appointment) {
    if (!appointment) {
        return "This session could not be found.";
    }
    if (appointment.appointment_status !== "Completed") {
        return "You can rate a tutor after the session is marked completed.";
    }
    if (REVIEW.some((row) => row.appointment_id === appointment.appointment_id)) {
        return "You already reviewed this session.";
    }
    return "";
}

// Saves a review for one of the logged-in student's Completed sessions.
// New reviews start Pending until an administrator approves them.
// Later: POST /api/appointments/:id/review
export async function submitReview(appointmentId, rating, text) {
    await fakeNetworkDelay(600);

    const appointment = APPOINTMENT.find(
        (row) => row.appointment_id === appointmentId && row.student_account_id === getCurrentAccountId()
    );

    const problem = reviewProblem(appointment);
    if (problem) {
        throw new Error(problem);
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        throw new Error("Choose a rating from 1 to 5 stars.");
    }

    const reviewText = text.trim();
    if (reviewText.length > REVIEW_TEXT_MAX) {
        throw new Error(`Keep the review to ${REVIEW_TEXT_MAX} characters or fewer.`);
    }

    const review = {
        review_id: nextId(REVIEW, "review_id"),
        appointment_id: appointmentId,
        review_rating: rating,
        review_text: reviewText || null,
        approval_status: "Pending",
    };

    REVIEW.push(review);
    return { ...review };
}
