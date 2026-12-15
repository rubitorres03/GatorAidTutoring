const express = require("express");
const { requireAuth } = require("../middleware/requireAuth");

const {
    getMyStudentApptController,
    getMyTutorApptController,
    bookApptController,
    confirmApptController,
    declineApptController,
    completeApptController,
    cancelApptController
} = require("../controllers/apptController");

const router = express.Router();

router.use(requireAuth);

// Get appointment belonging to logged-in student
router.get("/:appointmentId", getMyStudentApptController);

// Get appointment belonging to logged-in tutor
router.get("/:appointmentId", getMyTutorApptController);

// Request a tutoring appointment
router.post("/", bookApptController);

// Tutor confirms a tutoring appointment
router.post("/:appointmentId/confirm", confirmApptController);

// Tutor declines a tutoring appointment
router.post("/:appointmentId/decline", declineApptController);

// Tutor marks appointment as complete
router.post("/:appointmentId/complete", completeApptController);

// Tutor cancels an appointment
router.post("/:appointmentId/cancel", cancelApptController);

module.exports = router;


/*TODO LIST

  - getMyTutorAppt [x]
  - confirmAppt [x]
  - declineAppt [x]
  - completeAppt [x]
  - cancelAppt [x]

*/