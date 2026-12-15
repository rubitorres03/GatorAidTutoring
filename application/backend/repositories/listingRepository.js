const db = require("../db");
const {
    containsPattern,
    courseCodePattern,
    inList,
    modalityCondition,
    availableOnAnyDayCondition,
    availableDaysSelect,
    splitAvailableDays,
} = require("./searchFilters");

// Only listings the public may see: the listing is Approved, its
// Tutor Profile is Approved, and the tutor's Account is Active.
const PUBLIC_LISTING_JOINS = `
        FROM TUTOR_LISTING tl
        JOIN TUTOR_PROFILE tp ON tp.account_id = tl.tutor_account_id
        JOIN ACCOUNT a ON a.account_id = tl.tutor_account_id
        LEFT JOIN COURSE c ON c.course_id = tl.course_id
        LEFT JOIN DEPARTMENT d ON d.department_id = c.department_id
`;

const PUBLIC_LISTING_CONDITIONS = `
            tl.approval_status = 'Approved'
            AND tp.approval_status = 'Approved'
            AND a.account_status = 'Active'
`;

// The listing's own AVAILABILITY rows (the tutor's general availability is
// not a listing time)
const LISTING_AVAILABILITY_ROWS = "av.tutor_listing_id = tl.tutor_listing_id";

// filters.department, filters.modality and filters.availability are lists;
// a listing matches a filter when it matches any value in its list, and an
// empty list does not filter.
async function findAllListings(search = "", course = "", filters = {}) {
    // remove extra spaces from user input
    const cleanSearch = search.trim();
    const cleanCourse = course.trim();
    const departments = filters.department || [];
    const modalities = filters.modality || [];
    const days = filters.availability || [];

    // make it so search text can be found anywhere inside the searched fields
    const searchPattern = containsPattern(cleanSearch);

    // course = the listing's Course, shown as "<DEPT> <NUMBER>" (e.g. "CSC 648").
    // LEFT JOINs so topic-only listings (no course) still show up, with course = NULL.
    // Comparisons are case-insensitive by default in MySQL 8, so no LOWER() needed.
    const conditions = [
        { sql: PUBLIC_LISTING_CONDITIONS, values: [] },
        {
            sql: `(
                ? = ''
                OR tl.title LIKE ?
                OR tl.description LIKE ?
                OR a.name LIKE ?
                OR c.course_name LIKE ?
                OR CONCAT(d.department_abbreviation, c.course_number) LIKE ?
                OR c.course_number LIKE ?
                OR EXISTS (
                    SELECT 1
                    FROM TUTOR_LISTING_TAG tlt
                    JOIN TAG t ON t.tag_id = tlt.tag_id
                    WHERE tlt.tutor_listing_id = tl.tutor_listing_id
                    AND t.tag_name LIKE ?
                )
            )`,
            values: [
                cleanSearch,
                searchPattern, // title
                searchPattern, // description
                searchPattern, // tutor name
                searchPattern, // course name
                courseCodePattern(cleanSearch), // course code, spacing optional
                searchPattern, // "648"
                searchPattern, // tag name, e.g. "Exam Prep"
            ],
        },
    ];

    if (cleanCourse) {
        conditions.push({
            sql: "CONCAT(d.department_abbreviation, ' ', c.course_number) = ?",
            values: [cleanCourse],
        });
    }

    if (departments.length) {
        conditions.push(inList("d.department_name", departments));
    }

    if (modalities.length) {
        conditions.push(modalityCondition("tl.session_modality", modalities));
    }

    if (days.length) {
        conditions.push(availableOnAnyDayCondition(days, LISTING_AVAILABILITY_ROWS));
    }

    const sql = `
        SELECT
            tl.tutor_listing_id AS id,
            tl.title AS title,
            tl.description AS description,
            CONCAT(d.department_abbreviation, ' ', c.course_number) AS course,
            c.course_name AS courseName,
            a.name AS tutorName,
            d.department_name AS department,
            tl.session_modality AS modality,
            ${availableDaysSelect(LISTING_AVAILABILITY_ROWS)} AS available_days,
            (
                SELECT JSON_ARRAYAGG(t.tag_name)
                FROM TUTOR_LISTING_TAG tlt
                JOIN TAG t
                ON t.tag_id = tlt.tag_id
                WHERE tlt.tutor_listing_id = tl.tutor_listing_id
            ) AS tags
        ${PUBLIC_LISTING_JOINS}
        WHERE ${conditions.map((condition) => condition.sql).join("\n            AND ")}
        ORDER BY tl.tutor_listing_id;
    `;

    const values = conditions.flatMap((condition) => condition.values);

    // query() instead of execute(): the number of placeholders changes with
    // the filters, and prepared statements would be cached once per shape
    const [rows] = await db.query(sql, values);

    return rows.map((row) => ({
        ...row,
        available_days: splitAvailableDays(row.available_days),
        tags: row.tags ? (Array.isArray(row.tags) ? row.tags : JSON.parse(row.tags)) : [],
    }));
}

async function findListingById(id) {
    const [rows] = await db.execute(`
        SELECT
            tl.tutor_listing_id AS id,
            tl.title AS title,
            tl.description AS description,
            CONCAT(
                d.department_abbreviation,
                ' ',
                c.course_number
            ) AS course,
            c.course_name AS courseName,
            a.name AS tutorName,
            tl.tutor_account_id AS tutorId,
            tl.session_length AS sessionLength,
            tl.session_modality AS sessionModality,
            tl.approval_status AS approvalStatus,
            d.department_name AS department,
            tl.session_modality AS modality,
            ${availableDaysSelect(LISTING_AVAILABILITY_ROWS)} AS available_days,
            (
                SELECT JSON_ARRAYAGG(t.tag_name)
                FROM TUTOR_LISTING_TAG tlt
                JOIN TAG t
                  ON t.tag_id = tlt.tag_id
                WHERE tlt.tutor_listing_id = tl.tutor_listing_id
            ) AS tags
        ${PUBLIC_LISTING_JOINS}
        WHERE
            tl.tutor_listing_id = ?
            AND ${PUBLIC_LISTING_CONDITIONS}
        LIMIT 1;
    `, [id]);

    if (!rows.length) return null;

    // The same fields the search results carry, so the details page can
    // show department, modality and day badges
    return {
        ...rows[0],
        available_days: splitAvailableDays(rows[0].available_days),
        tags: rows[0].tags ? (Array.isArray(rows[0].tags) ? rows[0].tags : JSON.parse(rows[0].tags)) : [],
    };
}

async function findMyListings(tutorAccId) {
    const [rows] = await db.execute(
        `SELECT
            tl.tutor_listing_id,
            tl.tutor_account_id,
            tl.title,
            tl.description,
            tl.course_id,
            tl.session_length,
            tl.session_modality,
            tl.approval_status,
            tl.reviewed_by_account_id,
            tl.reviewed_date,
            tl.rejection_reason,
            CONCAT(d.department_abbreviation, ' ', c.course_number)
                AS course_code,
            c.course_name,
            (SELECT GROUP_CONCAT(t.tag_name ORDER BY t.tag_name SEPARATOR ', ')
             FROM TUTOR_LISTING_TAG tlt
             JOIN TAG t ON t.tag_id = tlt.tag_id
             WHERE tlt.tutor_listing_id = tl.tutor_listing_id
               AND t.tag_category = 'Subject') AS topic_names
         FROM TUTOR_LISTING tl
         LEFT JOIN COURSE c
           ON c.course_id = tl.course_id
         LEFT JOIN DEPARTMENT d
           ON d.department_id = c.department_id
         WHERE tl.tutor_account_id = ?
           AND tl.approval_status <> 'Removed'
         ORDER BY tl.tutor_listing_id DESC`,
        [tutorAccId]
    );

    // Fetch only this tutor's listing schedules, including pending listings.
    const [availability] = await db.execute(
        `SELECT av.availability_id, av.tutor_listing_id,
                DATE_FORMAT(av.start_date, '%Y-%m-%d') AS start_date,
                TIME_FORMAT(av.start_time, '%H:%i') AS start_time,
                TIME_FORMAT(av.end_time, '%H:%i') AS end_time,
                av.recurrence, DATE_FORMAT(av.end_date, '%Y-%m-%d') AS end_date
         FROM AVAILABILITY av
         JOIN TUTOR_LISTING tl ON tl.tutor_listing_id = av.tutor_listing_id
         WHERE tl.tutor_account_id = ? AND av.tutor_account_id = tl.tutor_account_id
           AND tl.approval_status <> 'Removed'
         ORDER BY av.start_date, av.start_time`,
        [tutorAccId]
    );
    return rows.map((listing) => ({
        ...listing,
        availability: availability.filter((row) => row.tutor_listing_id === listing.tutor_listing_id),
    }));
}

// The same global blocked dates used by listing search and session expansion.
async function findBlockedDates(connection = db) {
    const [rows] = await connection.execute(
        `SELECT DATE_FORMAT(blocked_date, '%Y-%m-%d') AS blocked_date, reason
         FROM BLOCKED_DATE WHERE blocked_date >= CURRENT_DATE ORDER BY blocked_date`
    );
    return rows;
}

module.exports = {
    findAllListings,
    findListingById,
    findMyListings,
    findBlockedDates
};
