const bcrypt = require("bcryptjs");
const {
    findAccountByEmail,
    createAccount,
    findAccountProfile,
    findAccountProfilePicture,
} = require("../repositories/accountRepository");

async function registerAccount(data) {
    const { name, email, password, major } = data || {};

    if (
        typeof name !== "string" ||
        typeof email !== "string" ||
        typeof password !== "string" ||
        (major !== undefined && typeof major !== "string")
    ) {
        const error = new Error("Invalid registration information.");
        error.status = 400;
        throw error;
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanMajor = major?.trim() || null;

    if (
        !cleanName ||
        cleanName.length > 50 ||
        (cleanMajor && cleanMajor.length > 100) ||
        cleanEmail.length > 255 ||
        !/^[^\s@]+@sfsu\.edu$/.test(cleanEmail)
    ) {
        const error = new Error("Enter valid name, major, and SFSU email.");
        error.status = 400;
        throw error;
    }

    if (password.length < 8 || bcrypt.truncates(password)) {
        const error = new Error(
            "Password must be at least 8 characters and no more than 72 UTF-8 bytes."
        );
        error.status = 400;
        throw error;
    }

    const existing = await findAccountByEmail(cleanEmail);

    if (existing) {
        const error = new Error("An account with this email already exists.");
        error.status = 409;
        throw error;
    }

    const passwordHash = await bcrypt.hash(password, 12);

    try {
        return await createAccount({
            name: cleanName,
            email: cleanEmail,
            passwordHash,
            major: cleanMajor,
        });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            const conflict = new Error("An account with this email already exists.");
            conflict.status = 409;
            throw conflict;
        }
        throw error;
    }
}

module.exports = {
    registerAccount,
    findAccountProfile,
    findAccountProfilePicture,
};
