const { findAllListings, findListingById } = require("../repositories/listingRepository");

async function searchListings(search = "", course = "") {

    return findAllListings(search, course);
}

module.exports = {
    searchListings,
    getListingById: findListingById
};
