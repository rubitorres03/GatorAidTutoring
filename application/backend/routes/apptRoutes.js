const express = require("express");
const { requireAuth } = require("../middleware/requireAuth");
const { getMyStudentApptController} = require("../controllers/apptController");

const router = express.Router();

router.use(requireAuth);

// get appt verifying it belongs to student
router.get("/:appointmentId", getMyStudentApptController);

module.exports = router;