const { registerAccount } = require("../services/accountService");

async function register(req, res, next) {
    try {
        const account = await registerAccount(req.body);
        return res.status(201).json({
            message: "Account created successfully.",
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

module.exports = { register };
