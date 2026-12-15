const express = require("express");
const db = require("../db");

const { getListings, getListing, createListingController} = require("../controllers/listingController");
const { validateListingSearch } = require("../middleware/validateListingSearch");

const router = express.Router();

// search and list tutor listings
router.get("/", validateListingSearch, getListings);
// details for one listing
router.get("/:id", getListing);

// create listing
//(add row to APPOINTMENTS table)
router.post("/", createListingController);


module.exports = router;
