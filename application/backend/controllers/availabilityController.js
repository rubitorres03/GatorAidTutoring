const {
    getMyGeneralAvailability,
    saveMyGeneralAvailability,
} = require("../services/availabilityService");

function sendError(error, res, next) {
    if (error.status) {
        return res.status(error.status).json({ error: error.message });
    }

    next(error);
}

async function getMyAvailability(req, res, next) {
    try {
        const availability = await getMyGeneralAvailability(req.account.account_id);
        res.json({ availability });
    } catch (error) {
        sendError(error, res, next);
    }
}

async function replaceMyAvailability(req, res, next) {
    try {
        const availability = await saveMyGeneralAvailability(req.account.account_id, req.body);
        res.json({ availability });
    } catch (error) {
        sendError(error, res, next);
    }
}

module.exports = {
    getMyAvailability,
    replaceMyAvailability,
};
