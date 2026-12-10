const express = require("express");
const { requireAuth } = require("../middleware/requireAuth");
const { getMyStudentApptController} = require("../controllers/apptController");

const router = express.Router();

router.use(requireAuth);

router.get("/:appointmentId", getMyStudentApptController);

module.exports = router;