const express = require("express");
const {
    login,
    logout,
    getMe,
    requireAuth,
} = require("../controllers/authController");

const router = express.Router();

router.post("/login", login);
router.post("/logout", requireAuth, logout);
router.get("/me", requireAuth, getMe);

module.exports = router;
