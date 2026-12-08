const express = require("express");
const {
    register,
    getOptions,
    getMyProfile,
    updateMyProfile,
    getMyProfilePicture,
} = require("../controllers/accountController");
const { requireAuth } = require("../middleware/requireAuth");

const router = express.Router();

router.post("/register", register);
router.get("/profile-options", getOptions);

router.get("/me", requireAuth, getMyProfile);
router.put("/me", requireAuth, updateMyProfile);

router.get("/me/profile-picture", requireAuth, getMyProfilePicture);

module.exports = router;
