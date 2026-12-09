const jwt = require("jsonwebtoken");
const db = require("../db");

const SESSION_TOKEN_ERRORS = [
    "JsonWebTokenError",
    "TokenExpiredError",
    "NotBeforeError",
];

// Reads the session cookie and finds the active account it belongs to.
// Returns { account } for a valid session, or { failure } with the message
// to show when there is no valid session. Database errors are thrown.
async function readSession(req) {
    const token = req.cookies?.gatoraid_session;

    if (!token || !process.env.JWT_SECRET) {
        return { failure: "Please log in to continue." };
    }

    let decoded;

    try {
        decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            { algorithms: ["HS256"] }
        );
    } catch (error) {
        if (SESSION_TOKEN_ERRORS.includes(error.name)) {
            return { failure: "Your session has expired. Please log in again." };
        }
        throw error;
    }

    const accountId = Number(decoded.sub);

    if (!Number.isSafeInteger(accountId) || accountId < 1) {
        return { failure: "Invalid session." };
    }

    const [rows] = await db.execute(
        `SELECT account_id, name, sfsu_email, role
         FROM ACCOUNT
         WHERE account_id = ?
           AND account_status = 'Active'
         LIMIT 1`,
        [accountId]
    );

    if (!rows.length) {
        return { failure: "Account not found or inactive." };
    }

    return { account: rows[0] };
}

// For routes that need a logged-in account: sets req.account, or answers
// 401 when there is no valid session.
async function requireAuth(req, res, next) {
    try {
        const session = await readSession(req);

        if (session.failure) {
            return res.status(401).json({ error: session.failure });
        }

        req.account = session.account;
        next();
    } catch (error) {
        next(error);
    }
}

// For routes that work both logged in and logged out (for example a picture
// its owner may always see, but others only sometimes). Sets req.account to
// the logged-in account, or to null for a guest or an expired session.
async function optionalAuth(req, res, next) {
    try {
        const session = await readSession(req);
        req.account = session.account || null;
        next();
    } catch (error) {
        next(error);
    }
}

module.exports = { requireAuth, optionalAuth };
