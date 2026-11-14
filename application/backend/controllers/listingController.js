const { searchListings, getListingById } = require("../services/listingService");

async function getListings(req, res) {
    const { search = "", category = "" } = req.query; // extract data from query + set defaults

    const results = await searchListings(search, category);

    res.status(200).json({
        search,
        category,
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

module.exports = {
    getListings,
    getListing
};
