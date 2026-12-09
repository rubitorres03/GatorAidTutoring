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
} = require("../controllers/accountController");
const { requireAuth, optionalAuth } = require("../middleware/requireAuth");
const { uploadProfilePicture } = require("../middleware/uploadProfilePicture");

const router = express.Router();

router.post("/register", register);
router.get("/profile-options", getOptions);

router.get("/me", requireAuth, getMyProfile);
router.put("/me", requireAuth, updateMyProfile);

router.get("/me/profile-picture", requireAuth, getMyProfilePicture);
router.put("/me/profile-picture", requireAuth, uploadProfilePicture, uploadMyProfilePicture);
router.delete("/me/profile-picture", requireAuth, deleteMyProfilePicture);

router.get("/accounts/:id/picture", optionalAuth, getAccountPicture("picture"));
router.get("/accounts/:id/thumbnail", optionalAuth, getAccountPicture("thumbnail"));

module.exports = router;
