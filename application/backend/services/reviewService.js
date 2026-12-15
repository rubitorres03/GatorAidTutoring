const { findAppt, findReviewByApptId, insertReview, findApprovedReviewsByTutor} 
    = require("../repositories/reviewRepository");

function createError(msg, status) {
    const error = new Error(msg);
    error.status = status;
    return error;
}

async function createReview(accId, apptId, rating, reviewText) {
    const numApptId = Number(apptId);

    // check appt id is valid
    if(!Number.isInteger(numApptId) || numApptId < 1) {
        throw createError("Invalid appointment ID.", 400);
    }

    // check rating is a whole JSON number from 1 to 5. It is not converted
    // first, so text like "4", true or [5] is refused instead of read as a number.
    if(!Number.isInteger(rating) || rating < 1 || rating > 5) {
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
    const reviewId = await insertReview(numApptId, rating, text);

    // Note from Daniel: For easy fix to auto approve
    // we change it to Approved
    return {
        review_id: reviewId,
        appointment_id: numApptId,
        review_rating: rating,
        review_text: text || null,
        approval_status: "Pending",
    };
}

async function getTutorReviews(tutorAccId) {
    const numTutorId = Number(tutorAccId);

    // check tutor id is a positive whole number
    if(!Number.isSafeInteger(numTutorId) || numTutorId < 1) {
        throw createError("Invalid tutor account ID.", 400);
    }

    return findApprovedReviewsByTutor(numTutorId);
}

module.exports = {
    createReview,
    getTutorReviews,
};