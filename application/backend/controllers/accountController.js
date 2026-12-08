const {
    registerAccount,
    findAccountProfile,
    findAccountProfilePicture,
    updateMyAccountProfile,
    getProfileOptions,
} = require("../services/accountService");

// Errors the services raise on purpose carry an HTTP status and a message
// meant for the user. Anything else is passed on to the error handler.
function sendError(error, res, next) {
    if (error.status) {
        return res.status(error.status).json({ error: error.message });
    }

    next(error);
}

async function register(req, res, next) {
    try {
        const account = await registerAccount(req.body);
        return res.status(201).json({
            message: "Account created successfully.",
            account,
        });
    } catch (error) {
        sendError(error, res, next);
    }
}

// Every course, tag and session modality, for the registration and
// account profile forms.
async function getOptions(req, res, next) {
    try {
        res.json(await getProfileOptions());
    } catch (error) {
        next(error);
    }
}

// The logged-in account's full account profile. The tutor profile has its own endpoint.
async function getMyProfile(req, res, next) {
    try {
        const profile = await findAccountProfile(req.account.account_id);

        if (!profile) {
            return res.status(404).json({ error: "Account not found." });
        }

        res.json(profile);
    } catch (error) {
        next(error);
    }
}

// Saves the logged-in account's account profile and answers with the
// updated account profile, in the same shape as GET /api/me.
async function updateMyProfile(req, res, next) {
    try {
        res.json(await updateMyAccountProfile(req.account.account_id, req.body));
    } catch (error) {
        sendError(error, res, next);
    }
}

// The logged-in account's profile picture as an image, or 404 when none is stored
async function getMyProfilePicture(req, res, next) {
    try {
        const picture = await findAccountProfilePicture(req.account.account_id);

        if (!picture) {
            return res.status(404).json({ error: "No profile picture." });
        }

        // Private to this account, so shared caches must not keep it
        res.set("Cache-Control", "private, no-cache");
        res.type(picture.profile_picture_type);
        res.send(picture.profile_picture);
    } catch (error) {
        next(error);
    }
}

module.exports = {
    register,
    getOptions,
    getMyProfile,
    updateMyProfile,
    getMyProfilePicture,
};
