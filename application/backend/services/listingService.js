const { findAllListings, findListingById } = require("../repositories/listingRepository");

async function searchListings(search = "", course = "", filters = {}) {

    return findAllListings(search, course, filters);
}

//---Receive submission from createListing form---//

async function createListing(listingData) {
    const response = await fetch("/api/listings",
        {
            method: "POST",
            headers:
            {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(listingData),
        }
    );

    if(!response.ok)
    {
        const error = await response.json();
        throw new Error(error.message || "Failed to create listing");
    }

    return await response.json();
}

module.exports = {
    searchListings,
    createListing,
    getListingById: findListingById
};
