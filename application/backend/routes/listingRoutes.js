const express = require("express");

const { getListings, getListing } = require("../controllers/listingController");
const { validateListingSearch } = require("../middleware/validateListingSearch");

const router = express.Router();

router.get("/", validateListingSearch, getListings);
router.get("/:id", getListing);

module.exports = router;
