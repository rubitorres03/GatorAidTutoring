const db = require("../db");

// The courses and tags an account picked are rows in four junction tables:
// two for the student side of the account (its account profile) and two for
// its tutor profile. Callers name the kind of selection, never a table, so
// user input can never become part of the SQL.
const SELECTION_TABLES = {
    studentCourses: { table: "ACCOUNT_COURSE", ownerColumn: "account_id", idColumn: "course_id" },
    studentTags: { table: "ACCOUNT_TAG", ownerColumn: "account_id", idColumn: "tag_id" },
    tutorCourses: { table: "TUTOR_PROFILE_COURSE", ownerColumn: "tutor_account_id", idColumn: "course_id" },
    tutorTags: { table: "TUTOR_PROFILE_TAG", ownerColumn: "tutor_account_id", idColumn: "tag_id" },
};

function tableFor(selectionType) {
    const selection = SELECTION_TABLES[selectionType];

    if (!selection) {
        throw new Error(`Unknown course or tag selection type: ${selectionType}`);
    }

    return selection;
}

// The IDs of the courses or tags an account picked, in ascending order.
// Pass a transaction's connection to read inside that transaction.
async function getSelectedIds(selectionType, accountId, connection = db) {
    const { table, ownerColumn, idColumn } = tableFor(selectionType);

    const [rows] = await connection.execute(
        `SELECT ${idColumn} AS id
         FROM ${table}
         WHERE ${ownerColumn} = ?
         ORDER BY ${idColumn}`,
        [accountId]
    );

    return rows.map(row => row.id);
}

// Replaces an account's picked courses or tags with exactly the given IDs:
// the old rows are deleted and the new ones inserted. Must run inside a
// transaction (see runAsTransaction) so a failed insert restores the old rows.
async function replaceSelections(connection, selectionType, accountId, ids) {
    const { table, ownerColumn, idColumn } = tableFor(selectionType);

    await connection.execute(
        `DELETE FROM ${table} WHERE ${ownerColumn} = ?`,
        [accountId]
    );

    if (!ids.length) return;

    await connection.query(
        `INSERT INTO ${table} (${ownerColumn}, ${idColumn}) VALUES ?`,
        [ids.map(id => [accountId, id])]
    );
}

module.exports = {
    getSelectedIds,
    replaceSelections,
};
