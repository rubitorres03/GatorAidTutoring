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

// get courses, tags for create tutor profile form
router.get("/options", getFormOptions);
// get logged in user's tutor profile
router.get("/", getMyProfile);
// send tutor profile creation application
router.post("/", createProfile);
// update logged in user's tutor profile
router.put("/", updateProfile);

module.exports = router;
