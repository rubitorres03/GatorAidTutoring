const express = require("express");
const { requireAuth } = require("../middleware/requireAuth");
const { submitReview, listTutorReviews} = require("../controllers/reviewController");

const router = express.Router();

// submit review
router.post("/appointments/:appointmentId", requireAuth, submitReview);

// get all reviews for a tutor
router.get("/tutors/:tutorAccountId", listTutorReviews);

module.exports = router;