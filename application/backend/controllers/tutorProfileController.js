const {
    findMyTutorProfile,
    getTutorProfileOptions,
    createMyTutorProfile,
} = require("../services/tutorProfileService");

async function getMyProfile(req, res, next) {
    try {
        const profile = await findMyTutorProfile(req.account.account_id);
        res.json(profile);
    } catch (error) {
        next(error);
    }
}

async function getFormOptions(req, res, next) {
    try {
        const options = await getTutorProfileOptions();
        res.json(options);
    } catch (error) {
        next(error);
    }
}

async function createProfile(req, res, next) {
    try {
        const profile = await createMyTutorProfile(
            req.account.account_id,
            req.body
        );

        res.status(201).json({
            message: "Tutor application submitted successfully.",
            profile,
        });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                error: "You already have a tutor profile.",
            });
        }

        if (error.status) {
            return res.status(error.status).json({
                error: error.message,
            });
        }

        next(error);
    }
}

module.exports = {
    getMyProfile,
    getFormOptions,
    createProfile
};
