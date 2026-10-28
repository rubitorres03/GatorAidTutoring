const { searchListings } = require("../services/listingService");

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

module.exports = {
    getListings
};
