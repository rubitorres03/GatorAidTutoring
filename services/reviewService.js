const { findAppt, findReviewByApptId, insertReview, findApprovedReviewsByTutor} 
    = require("../repositories/reviewRepository");

function createError(msg, status) {
    const error = new Error(msg);
    error.status = status;
    return error;
}

async function createReview(accId, apptId, rating, reviewText) {
    const numApptId = Number(apptId);
    const numRating = Number(rating);

    // check appt id is valid
    if(!Number.isInteger(numApptId) || numApptId < 1) {
        throw createError("Invalid appointment ID.", 400);
    }

    // check rating is valid
    if(!Number.isInteger(numRating) || numRating < 1 || numRating > 5) {
        throw createError("Rating must be between 1 and 5.", 400);
    }

    // trim text, set to empty if only whitespace or not a string
    const text = typeof reviewText === "string" ? reviewText.trim() : "";

    // check length of text
    if(text.length > 600) {
        throw createError("Review must be 600 characters or less.", 400);
    }

    const appt = await findAppt(numApptId);

    // no appt in db with that id
    if(!appt) {
        throw createError("Appointment not found.", 404);
    }

    // check user is allowed to access appt/review
    if(appt.student_account_id !== accId) {
        throw createError("Only the student assigned to this appointment can review it.", 403);
    }

    // check appt is completed
    if(appt.appointment_status !== "Completed") {
        throw createError("Only completed appointments can be reviewed.", 400);
    }

    // check if review already exists
    const existingReview = await findReviewByApptId(numApptId);
    if(existingReview) {
        throw createError("This appointment already has a review.", 409);
    }

    // ok, proceed :)
    const reviewId = await insertReview(numApptId, numRating, text);

    return {
        review_id: reviewId,
        appointment_id: numApptId,
        review_rating: numRating,
        review_text: text || null,
        approval_status: "Pending",
    };
}

async function getTutorReviews(tutorAccId) {
    return findApprovedReviewsByTutor(Number(tutorAccId));
}

module.exports = {
    createReview,
    getTutorReviews,
};