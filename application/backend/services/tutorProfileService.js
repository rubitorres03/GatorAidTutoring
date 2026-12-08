const {
    findMyTutorProfile,
    insertTutorProfile,
    updateTutorProfile,
} = require("../repositories/tutorProfileRepository");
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

module.exports = {
    findMyTutorProfile,
    getTutorProfileOptions,
    createMyTutorProfile,
    updateMyTutorProfile,
};
