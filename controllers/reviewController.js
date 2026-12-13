const { createReview, getTutorReviews} = require("../services/reviewService");

async function submitReview(req, res, next) {
    try {
        const review = await createReview(
            req.account.account_id,
            req.params.appointmentId,
            req.body.rating,
            req.body.reviewText
        );

        // created
        res.status(201).json(review);
    } catch(error) {
        // double checking conflict to be safe
        if(error.code === "ER_DUP_ENTRY") {
            // conflict
            return res.status(409).json({
                error: "This appointment already has a review.",
            });
        }

        if(error.status) {
            return res.status(error.status).json({
                error: error.message,
            });
        }

        next(error);
    }
}

async function listTutorReviews(req, res, next) {
    try {
        const reviews = await getTutorReviews(req.params.tutorAccountId);
        res.json(reviews);
    } catch(error) {
        next(error);
    }
}

module.exports = {
    submitReview,
    listTutorReviews,
};