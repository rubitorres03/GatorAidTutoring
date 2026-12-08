const jwt = require("jsonwebtoken");
const db = require("../db");

async function requireAuth(req, res, next) {
    const token = req.cookies?.gatoraid_session;

    if (!token || !process.env.JWT_SECRET) {
        return res.status(401).json({
            error: "Please log in to continue.",
        });
    }

    try {
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            { algorithms: ["HS256"] }
        );

        const accountId = Number(decoded.sub);

        if (!Number.isSafeInteger(accountId) || accountId < 1) {
            return res.status(401).json({
                error: "Invalid session.",
            });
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
            return res.status(401).json({
                error: "Account not found or inactive.",
            });
        }

        req.account = rows[0];
        next();
    } catch (error) {
        if (error.name === "JsonWebTokenError" ||
            error.name === "TokenExpiredError" ||
            error.name === "NotBeforeError") {
            return res.status(401).json({
                error: "Your session has expired. Please log in again.",
            });
        }

        next(error);
    }
}

module.exports = { requireAuth };
