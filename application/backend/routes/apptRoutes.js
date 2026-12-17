const express = require("express");
const { requireAuth } = require("../middleware/requireAuth");
const { getMyStudentApptController, listMyStudentApptsController, confirmTutorApptController,
        declineTutorApptController, cancelStudentApptController, cancelTutorApptController,
        getMyTutorApptsController, completeTutorApptController }
    = require("../controllers/apptController");

const { createAppointment } = require("../controllers/bookingController");

const studentRouter = express.Router();
const tutorRouter = express.Router();

studentRouter.use(requireAuth);
tutorRouter.use(requireAuth);

// list the logged-in student's appts, oldest first
studentRouter.get("/", listMyStudentApptsController);

// request appt
studentRouter.post("/", createAppointment);

// get appt verifying it belongs to student
studentRouter.get("/:appointmentId", getMyStudentApptController);

// cancel appt as a student
studentRouter.post("/:id/cancel", cancelStudentApptController);

// list the logged in tutor's appts
tutorRouter.get("/", getMyTutorApptsController);

// confirm appt request as a tutor
tutorRouter.post("/:id/confirm", confirmTutorApptController);

// decline a student as a tutor: one waiting in the queue (Requested) or one
// already confirmed, which reopens the spot
tutorRouter.post("/:id/decline", declineTutorApptController);

// cancel a whole session as a tutor. :id is any Requested or Confirmed
// appointment in it; the date is removed from the listing's schedule and
// every Requested or Confirmed appointment in the session is cancelled
tutorRouter.post("/:id/cancel-session", cancelTutorApptController);

// set confirmed appt to complete
tutorRouter.post("/:id/complete", completeTutorApptController);

module.exports = {
    studentRouter,
    tutorRouter
};
