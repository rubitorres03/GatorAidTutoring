const express = require("express");
const { requireAuth } = require("../middleware/requireAuth");
const { getMyStudentApptController, listMyStudentApptsController, confirmTutorApptController,
        declineTutorApptController }
    = require("../controllers/apptController");

const studentRouter = express.Router();
const tutorRouter = express.Router();

studentRouter.use(requireAuth);
tutorRouter.use(requireAuth);

// list the logged-in student's appts, oldest first
studentRouter.get("/", listMyStudentApptsController);

// get appt verifying it belongs to student
studentRouter.get("/:appointmentId", getMyStudentApptController);

// confirm appt request as a tutor
tutorRouter.post("/:id/confirm", confirmTutorApptController);

// decline appt request as a tutor
tutorRouter.post("/:id/decline", declineTutorApptController);

module.exports = {
    studentRouter,
    tutorRouter
};
