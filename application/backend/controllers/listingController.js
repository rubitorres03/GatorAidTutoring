const { searchListings, getListingById, getMyListings } = require("../services/listingService");
const { splitFilterList } = require("../middleware/validateListingSearch");

async function getListings(req, res) {
    const { search = "", course = "", department = "", modality = "", availability = "" } = req.query; // extract data from query + set defaults

    // department, modality and availability may list several values, comma-separated
    const results = await searchListings(search, course, {
        department: splitFilterList(department),
        modality: splitFilterList(modality),
        availability: splitFilterList(availability),
    });

    res.status(200).json({
        search,
        course,
        department,
        modality,
        availability,
        count: results.length,
        results
    });
}

async function getListing(req, res) {
    const { id } = req.params;
    if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) {
        return res.status(400).json({ error: "Invalid listing ID." });
    }

    const listing = await getListingById(id);
    if (!listing) {
        return res.status(404).json({ error: "Listing not found." });
    }
    res.json(listing);
}

async function getMyListingsController(req, res, next) {
    try {
        const listings = await getMyListings(req.account.account_id);
        res.json(listings);
    } catch(error) {
        if(error.status) {
            return res.status(error.status).json({
                error: error.message
            });
        }

        next(error);
    }
}

module.exports = {
    getListings,
    getListing,
    getMyListingsController
};
