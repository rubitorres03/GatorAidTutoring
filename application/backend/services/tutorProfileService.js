const {
    findMyTutorProfile,
    insertTutorProfile,
    updateTutorProfile,
    findPublicTutorProfile,
} = require("../repositories/tutorProfileRepository");
const { findUpcomingGeneralAvailability } = require("../repositories/availabilityRepository");
const { getProfileOptions } = require("./profileOptionsService");
const { validateTutorInput } = require("./validation");

async function getTutorProfileOptions() {
    return getProfileOptions();
}

async function createMyTutorProfile(accountId, data) {
    const profile = await validateTutorInput(data);
    return insertTutorProfile(accountId, profile);
}

// Edits the logged-in account's tutor profile with the same rules used when
// it was created. Only an Approved tutor profile can be edited.
async function updateMyTutorProfile(accountId, data) {
    const profile = await validateTutorInput(data);
    return updateTutorProfile(accountId, profile);
}

// The tutor profile anyone can view, including a guest (a visitor with no
// account), or null when the tutor profile is not Approved or its account is
// not Active. Includes the general availability that has not ended yet.
async function getPublicTutorProfile(accountId) {
    const tutor = await findPublicTutorProfile(accountId);
    if (!tutor) return null;

    const { has_profile_picture: hasPicture, ...fields } = tutor;
    const availability = await findUpcomingGeneralAvailability(accountId);

    return {
        ...fields,
        // Pictures are served by their own endpoints so this stays small JSON
        profile_picture_url: hasPicture ? `/api/accounts/${accountId}/picture` : null,
        profile_thumbnail_url: hasPicture ? `/api/accounts/${accountId}/thumbnail` : null,
        availability,
    };
}

module.exports = {
    findMyTutorProfile,
    getTutorProfileOptions,
    createMyTutorProfile,
    updateMyTutorProfile,
    getPublicTutorProfile,
};
