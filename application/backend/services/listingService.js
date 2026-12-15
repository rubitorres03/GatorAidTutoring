const { findAllListings, findListingById, findMyListings } 
    = require("../repositories/listingRepository");

function errorWithStatus(msg, status) {
    const error = new Error(msg);
    error.status = status;
    return error;
}

function validId(value) {
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
}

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

async function getMyListings(tutorAccId) {
    const validTutorId = validId(tutorAccId);

    // check tutor id is valid
    if(!validTutorId) {
        throw errorWithStatus("Invalid tutor account ID.", 400);
    }

    return findMyListings(validTutorId);
}

module.exports = {
    searchListings,
    createListing,
    getListingById: findListingById,
    getMyListings
};
