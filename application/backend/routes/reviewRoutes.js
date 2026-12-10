const express = require("express");
const { requireAuth } = require("../middleware/requireAuth");
const { submitReview, listTutorReviews} = require("../controllers/reviewController");

const router = express.Router();

router.post("/appointments/:appointmentId", requireAuth, submitReview);

router.get("/tutors/:tutorAccountId", listTutorReviews);

module.exports = router;