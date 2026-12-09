const express = require("express");
const { getTutor } = require("../controllers/tutorController");

// Mounted at /api/tutors: public tutor profiles, open to everyone.
const router = express.Router();

router.get("/:id", getTutor);

module.exports = router;
