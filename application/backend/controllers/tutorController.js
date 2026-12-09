const { getPublicTutorProfile } = require("../services/tutorProfileService");

// GET /api/tutors/:id: a tutor's public tutor profile. No login is needed.
// Any ID that is not an Approved tutor profile on an Active account answers
// 404, the same as an ID that does not exist.
async function getTutor(req, res, next) {
    try {
        const accountId = Number(req.params.id);
        const tutor = Number.isSafeInteger(accountId) && accountId > 0
            ? await getPublicTutorProfile(accountId)
            : null;

        if (!tutor) {
            return res.status(404).json({ error: "Tutor not found." });
        }

        res.json(tutor);
    } catch (error) {
        next(error);
    }
}

module.exports = { getTutor };
