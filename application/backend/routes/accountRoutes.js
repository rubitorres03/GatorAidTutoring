const express = require("express");
const {
    register,
    getOptions,
    getMyProfile,
    updateMyProfile,
    getMyProfilePicture,
    uploadMyProfilePicture,
    deleteMyProfilePicture,
    getAccountPicture,
    updateGameStatsController,
    getStatisticsController
} = require("../controllers/accountController");
const { requireAuth, optionalAuth } = require("../middleware/requireAuth");
const { uploadProfilePicture } = require("../middleware/uploadProfilePicture");
const { registrationLimiter } = require("../middleware/authRateLimit");

const { listDepartments } = require("../repositories/courseTagCatalogRepository");

const router = express.Router();

// Public academic catalog for guest search filters.
router.get("/departments", async (req, res, next) => {
    try {
        res.json({ departments: await listDepartments() });
    } catch (error) {
        next(error);
    }
});

// register account
router.post("/register", registrationLimiter, register);
// get courses, tags, modalities
router.get("/profile-options", getOptions);

// get profile
router.get("/me", requireAuth, getMyProfile);
// update profile
router.put("/me", requireAuth, updateMyProfile);

// get profile picture
router.get("/me/profile-picture", requireAuth, getMyProfilePicture);
// update profile picture
router.put("/me/profile-picture", requireAuth, uploadProfilePicture, uploadMyProfilePicture);
// delete profile picture
router.delete("/me/profile-picture", requireAuth, deleteMyProfilePicture);

// for profile pictures, publically accessible (when not logged in)
router.get("/accounts/:id/picture", optionalAuth, getAccountPicture("picture"));
router.get("/accounts/:id/thumbnail", optionalAuth, getAccountPicture("thumbnail"));

// for retrieving the gamification stats
router.get("/accounts/:id/get-stats", requireAuth, getStatisticsController);
// for updating the gamification statistics
router.put("/accounts/:id/update-stats", requireAuth, updateGameStatsController);

module.exports = router;
