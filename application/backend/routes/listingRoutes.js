const express = require("express");

const { getListings } = require("../controllers/listingController");
const { validateListingSearch } = require("../middleware/validateListingSearch");

const router = express.Router();

router.get("/", validateListingSearch, getListings);

module.exports = router;
