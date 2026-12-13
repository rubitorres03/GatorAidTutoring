const express = require("express");
const { getTutor, searchTutors } = require("../controllers/tutorController");
const { validateTutorSearch } = require("../middleware/validateListingSearch");

// Mounted at /api/tutors: public tutor profiles, open to everyone.
const router = express.Router();

// search public tutor profiles
router.get("/", validateTutorSearch, searchTutors);
// for tutor profile details, publically accessible (when not logged in)
router.get("/:id", getTutor);

module.exports = router;
