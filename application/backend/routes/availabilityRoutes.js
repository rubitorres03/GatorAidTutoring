const express = require("express");
const { requireAuth } = require("../middleware/requireAuth");
const {
    getMyAvailability,
    replaceMyAvailability,
} = require("../controllers/availabilityController");

// Mounted at /api/me/availability: the logged-in tutor's general availability.
const router = express.Router();

router.use(requireAuth);

router.get("/", getMyAvailability);
router.put("/", replaceMyAvailability);

module.exports = router;
