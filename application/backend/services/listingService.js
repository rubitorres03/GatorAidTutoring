const { findAllListings, findListingById } = require("../repositories/listingRepository");

async function searchListings(search = "", category = "") {
    // const searchTerm = search.toLowerCase();
    // const categoryTerm = category.toLowerCase();

    // const listings = await findAllListings();

    // return listings.filter((listing) => {
    //     const matchesSearch =
    //         listing.title.toLowerCase().includes(searchTerm) ||
    //         listing.description.toLowerCase().includes(searchTerm);

    //     const matchesCategory =
    //         listing.category.toLowerCase() === categoryTerm;

    //     return (!searchTerm || matchesSearch) &&
    //         (!categoryTerm || matchesCategory);
    // });
    return findAllListings(search, category);
}

module.exports = {
    searchListings,
    getListingById: findListingById
};
