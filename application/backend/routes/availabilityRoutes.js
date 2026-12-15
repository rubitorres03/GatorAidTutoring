const express = require("express");
const { requireAuth } = require("../middleware/requireAuth");
const {
    getMyAvailability,
    replaceMyAvailability,
} = require("../controllers/availabilityController");

// Mounted at /api/me/availability: the logged-in tutor's general availability.
const router = express.Router();

router.use(requireAuth);

// get availability
router.get("/", getMyAvailability);
// update availability
router.put("/", replaceMyAvailability);

module.exports = router;
