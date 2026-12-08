const db = require("../db");

async function findAccountByEmail(email) {
    const [rows] = await db.execute(
        "SELECT account_id FROM ACCOUNT WHERE sfsu_email = ? LIMIT 1",
        [email]
    );

    return rows[0] || null;
}

// Pass a transaction's connection to create the account inside that
// transaction, so its picked courses and tags are saved together with it.
async function createAccount({ name, email, passwordHash, major }, connection = db) {
    const [result] = await connection.execute(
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


// An active account's full account profile: the account fields, whether a
// picture is stored, and the courses and tags the account picked. The tutor
// profile is not included. The password hash and the picture bytes are
// never selected here.
async function findAccountProfile(accountId) {
    const [rows] = await db.execute(
        `SELECT account_id, name, sfsu_email, role, major, account_bio,
                profile_picture IS NOT NULL AS has_profile_picture
         FROM ACCOUNT
         WHERE account_id = ? AND account_status = 'Active'
         LIMIT 1`,
        [accountId]
    );

    if (!rows.length) return null;

    const [courses] = await db.execute(
        `SELECT c.course_id,
                CONCAT(d.department_abbreviation, ' ', c.course_number) AS code,
                c.course_name AS name
         FROM ACCOUNT_COURSE ac
         JOIN COURSE c ON c.course_id = ac.course_id
         JOIN DEPARTMENT d ON d.department_id = c.department_id
         WHERE ac.account_id = ?
         ORDER BY d.department_abbreviation, c.course_number`,
        [accountId]
    );

    const [tags] = await db.execute(
        `SELECT t.tag_id, t.tag_name AS name, t.tag_category AS category
         FROM ACCOUNT_TAG atg
         JOIN TAG t ON t.tag_id = atg.tag_id
         WHERE atg.account_id = ?
         ORDER BY t.tag_category, t.tag_name`,
        [accountId]
    );

    const { has_profile_picture: hasPicture, ...account } = rows[0];

    return {
        ...account,
        // The picture is served by its own endpoint so the profile stays small JSON
        profile_picture_url: hasPicture ? "/api/me/profile-picture" : null,
        courses,
        tags,
    };
}

async function findAccountProfilePicture(accountId) {
    const [rows] = await db.execute(
        `SELECT profile_picture, profile_picture_type
         FROM ACCOUNT
         WHERE account_id = ? AND account_status = 'Active'
           AND profile_picture IS NOT NULL
         LIMIT 1`,
        [accountId]
    );

    return rows[0] || null;
}

// Updates the editable account profile fields of an active account. Returns
// false when no active account has this ID.
async function updateAccountProfileFields(connection, accountId, { name, major, account_bio }) {
    const [result] = await connection.execute(
        `UPDATE ACCOUNT
         SET name = ?, major = ?, account_bio = ?
         WHERE account_id = ? AND account_status = 'Active'`,
        [name, major, account_bio, accountId]
    );

    return result.affectedRows > 0;
}

module.exports = {
    findAccountByEmail,
    createAccount,
    findAccountForLogin,
    findAccountProfile,
    findAccountProfilePicture,
    updateAccountProfileFields,
};
