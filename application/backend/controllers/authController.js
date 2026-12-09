const {
    loginAccount,
    createAuthToken,
} = require("../services/authService");

const { requireAuth } = require("../middleware/requireAuth");

const COOKIE_NAME = "gatoraid_session";

const cookieOptions = {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    maxAge: 8 * 60 * 60 * 1000,
    path: "/",
};

async function login(req, res, next) {
    try {
        const { email, password } = req.body || {};
        const account = await loginAccount(email, password);
        const token = createAuthToken(account);

        res.cookie(COOKIE_NAME, token, cookieOptions);

        return res.json({
            message: "Logged in successfully.",
            account,
        });
    } catch (error) {
        if (error.status) {
            return res.status(error.status).json({
                error: error.message,
            });
        }

        next(error);
    }
}

function logout(req, res) {
    res.clearCookie(COOKIE_NAME, {
        httpOnly: true,
        sameSite: "strict",
        secure: process.env.NODE_ENV === "production",
        path: "/",
    });

    res.json({ message: "Logged out successfully." });
}

function getMe(req, res) {
    res.json({ account: req.account });
}

module.exports = {
    login,
    logout,
    getMe,
    requireAuth,
};
