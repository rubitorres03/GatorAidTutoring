const db = require("../db");

async function findAccountByEmail(email) {
    const [rows] = await db.execute(
        "SELECT account_id FROM ACCOUNT WHERE sfsu_email = ? LIMIT 1",
        [email]
    );

    return rows[0] || null;
}

async function createAccount({ name, email, passwordHash, major }) {
    const [result] = await db.execute(
        `INSERT INTO ACCOUNT
         (name, sfsu_email, password_hash, major)
         VALUES (?, ?, ?, ?)`,
        [name, email, passwordHash, major]
    );

    return {
        account_id: result.insertId,
        name,
        sfsu_email: email,
        major,
        role: "Student",
    };
}


async function findAccountForLogin(email) {
    const [rows] = await db.execute(
        `SELECT account_id, name, sfsu_email,
                password_hash, role, account_status
         FROM ACCOUNT
         WHERE sfsu_email = ?
         LIMIT 1`,
        [email]
    );

    return rows[0] || null;
}


module.exports = { findAccountByEmail, createAccount, findAccountForLogin };
