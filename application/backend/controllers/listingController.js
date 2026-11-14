const { searchListings } = require("../services/listingService");

async function getListings(req, res) {
    const { search = "", course = "" } = req.query; // extract data from query + set defaults

    const results = await searchListings(search, course);

    res.status(200).json({
        search,
        course,
        count: results.length,
        results
    });
}

module.exports = {
    getListings
};
