const { findAllListings } = require("../repositories/listingRepository");

async function searchListings(search = "", category = "") {

    return findAllListings(search, category);
}

module.exports = {
    searchListings
};
