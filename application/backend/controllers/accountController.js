const {
    registerAccount,
    findAccountProfile,
    findAccountProfilePicture,
    updateMyAccountProfile,
    getProfileOptions,
    updateGameStats,
    getStatistics
} = require("../services/accountService");
const {
    saveMyProfilePicture,
    removeMyProfilePicture,
    findPictureForViewer,
} = require("../services/profilePictureService");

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

// Sends a stored image. Pictures are only cached privately (by the viewer's
// own browser) and checked again on each use, so a removed or replaced
// picture is not shown from a cache. nosniff makes browsers trust the type
// sent here rather than guess one from the uploaded bytes.
function sendImage(res, data, type) {
    res.set("Cache-Control", "private, no-cache");
    res.set("X-Content-Type-Options", "nosniff");
    res.type(type);
    res.send(data);
}

// The logged-in account's profile picture as an image, or 404 when none is stored
async function getMyProfilePicture(req, res, next) {
    try {
        const picture = await findAccountProfilePicture(req.account.account_id);

        if (!picture) {
            return res.status(404).json({ error: "No profile picture." });
        }

        sendImage(res, picture.profile_picture, picture.profile_picture_type);
    } catch (error) {
        next(error);
    }
}

async function uploadMyProfilePicture(req, res, next) {
    try {
        res.json(await saveMyProfilePicture(req.account.account_id, req.files));
    } catch (error) {
        sendError(error, res, next);
    }
}

async function deleteMyProfilePicture(req, res, next) {
    try {
        res.json(await removeMyProfilePicture(req.account.account_id));
    } catch (error) {
        sendError(error, res, next);
    }
}

// GET /api/accounts/:id/picture and /thumbnail. A picture the viewer may not
// see answers 404, the same as a missing one, so private student account
// profiles cannot be detected.
function getAccountPicture(size) {
    return async function (req, res, next) {
        try {
            const accountId = Number(req.params.id);
            const picture = Number.isSafeInteger(accountId) && accountId > 0
                ? await findPictureForViewer(req.account?.account_id, accountId, size)
                : null;

            if (!picture) {
                return res.status(404).json({ error: "No profile picture." });
            }

            sendImage(res, picture.data, picture.type);
        } catch (error) {
            next(error);
        }
    };
}

async function getStatisticsController(req,res,next){
   try {
        const result = await getStatistics(req.account.account_id);

        return res.json(result);
    } catch (error) {
        return next(error);
    } 
}

async function updateGameStatsController(req, res, next) {
    try {
        const result = await updateGameStats(
            req.account.account_id,
            req.params.apptId
        );

        return res.json(result);
    } catch (error) {
        return next(error);
    }
}

module.exports = {
    register,
    getOptions,
    getMyProfile,
    updateMyProfile,
    getMyProfilePicture,
    uploadMyProfilePicture,
    deleteMyProfilePicture,
    getAccountPicture,
    getStatisticsController,
    updateGameStatsController,
};
