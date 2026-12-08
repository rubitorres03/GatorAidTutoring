const {
    findMyTutorProfile,
    insertTutorProfile,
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

module.exports = {
    findMyTutorProfile,
    getTutorProfileOptions,
    createMyTutorProfile
};
