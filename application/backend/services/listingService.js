const { findAllListings, findListingById } = require("../repositories/listingRepository");

async function searchListings(search = "", course = "", filters = {}) {

    return findAllListings(search, course, filters);
}

module.exports = {
    searchListings,
    getListingById: findListingById
};
