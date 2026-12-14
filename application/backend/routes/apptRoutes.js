const express = require("express");
const { requireAuth } = require("../middleware/requireAuth");
const { getMyStudentApptController, listMyStudentApptsController, confirmTutorApptController,
        declineTutorApptController, cancelStudentApptController, cancelTutorApptController,
        getMyTutorApptsController, completeTutorApptController }
    = require("../controllers/apptController");

const studentRouter = express.Router();
const tutorRouter = express.Router();

studentRouter.use(requireAuth);
tutorRouter.use(requireAuth);

// list the logged-in student's appts, oldest first
studentRouter.get("/", listMyStudentApptsController);

// get appt verifying it belongs to student
studentRouter.get("/:appointmentId", getMyStudentApptController);

// cancel appt as a student
studentRouter.post("/:id/cancel", cancelStudentApptController);

// list the logged in tutor's appts
tutorRouter.get("/", getMyTutorApptsController);

// confirm appt request as a tutor
tutorRouter.post("/:id/confirm", confirmTutorApptController);

// decline appt request as a tutor (only works on requested sessions)
tutorRouter.post("/:id/decline", declineTutorApptController);

// cancel appt as a tutor (works on confirmed sessions)
tutorRouter.post("/:id/cancel-session", cancelTutorApptController);

// set confirmed appt to complete
tutorRouter.post("/:id/complete", completeTutorApptController);

module.exports = {
    studentRouter,
    tutorRouter
};
