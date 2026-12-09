const express = require("express");
const { requireAuth } = require("../middleware/requireAuth");

const {
    getMyProfile,
    getFormOptions,
    createProfile,
    updateProfile,
} = require("../controllers/tutorProfileController");

const router = express.Router();

router.use(requireAuth);

router.get("/options", getFormOptions);
router.get("/", getMyProfile);
router.post("/", createProfile);
router.put("/", updateProfile);

module.exports = router;
