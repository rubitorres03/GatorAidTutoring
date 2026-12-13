const express = require("express");
const { requireAuth } = require("../middleware/requireAuth");
const { getMyStudentApptController, listMyStudentApptsController } = require("../controllers/apptController");

const router = express.Router();

router.use(requireAuth);

// list the logged-in student's appts, oldest first
router.get("/", listMyStudentApptsController);

// get appt verifying it belongs to student
router.get("/:appointmentId", getMyStudentApptController);

module.exports = router;
