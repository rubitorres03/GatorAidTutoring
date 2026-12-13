const express = require("express");
const {
    login,
    logout,
    getMe,
    requireAuth,
} = require("../controllers/authController");

const router = express.Router();

// login
router.post("/login", login);
// logout
router.post("/logout", requireAuth, logout);
// returns login/role state
router.get("/me", requireAuth, getMe);

module.exports = router;
