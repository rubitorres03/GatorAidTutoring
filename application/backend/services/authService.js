const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const {
    findAccountForLogin,
} = require("../repositories/accountRepository");

async function loginAccount(email, password) {
    if (
        typeof email !== "string" ||
        typeof password !== "string"
    ) {
        const error = new Error("Invalid email or password.");
        error.status = 401;
        throw error;
    }

    const account = await findAccountForLogin(
        email.trim().toLowerCase()
    );

    if (
        !account ||
        account.account_status !== "Active" ||
        !(await bcrypt.compare(password, account.password_hash))
    ) {
        const error = new Error("Invalid email or password.");
        error.status = 401;
        throw error;
    }

    return {
        account_id: account.account_id,
        name: account.name,
        sfsu_email: account.sfsu_email,
        role: account.role,
    };
}

function createAuthToken(account) {
    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET is not configured.");
    }

    return jwt.sign(
        { sub: String(account.account_id) },
        process.env.JWT_SECRET,
        {
            algorithm: "HS256",
            expiresIn: "8h",
        }
    );
}

module.exports = {
    loginAccount,
    createAuthToken
};
