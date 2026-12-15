const express = require("express");
const { requireAuth } = require("../middleware/requireAuth");

const { getListings, getListing, getMyListingsController, createListingController, getBlockedDatesController } = require("../controllers/listingController");
const { validateListingSearch } = require("../middleware/validateListingSearch");

const { optionalAuth } = require("../middleware/requireAuth");
const { getListingSessions } = require("../controllers/bookingController");

const router = express.Router();

// search and list tutor listings
router.get("/", validateListingSearch, getListings);
// Dates that cannot be offered in a listing
router.get("/blocked-dates", requireAuth, getBlockedDatesController);
// details for one listing
router.get("/:id/sessions", optionalAuth, getListingSessions);
router.get("/:id", getListing);

// create listing as the logged-in tutor
router.post("/", requireAuth, createListingController);


module.exports = router;
