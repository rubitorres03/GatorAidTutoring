const db = require("../db");

// WEEKDAY() in MySQL numbers days Monday = 0 ... Sunday = 6
const WEEKDAY_INDEX = {
    Monday: 0,
    Tuesday: 1,
    Wednesday: 2,
    Thursday: 3,
    Friday: 4,
    Saturday: 5,
    Sunday: 6,
};

// Only listings the public may see (M2 §5.4): the listing is Approved, its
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

async function findAllListings(search = "", course = "", filters = {}) {
    // remove extra spaces from user input
    const cleanSearch = search.trim();
    const cleanCourse = course.trim();
    const cleanDepartment = (filters.department || "").trim();
    const cleanModality = (filters.modality || "").trim();
    const cleanAvailability = (filters.availability || "").trim();

    // -1 = no day chosen (the middleware already rejects unknown day names)
    const weekday = WEEKDAY_INDEX[cleanAvailability] ?? -1;

    // make it so search text can be found anywhere inside the searched fields
    const searchPattern = `%${cleanSearch}%`;

    // course = the listing's Course, shown as "<DEPT> <NUMBER>" (e.g. "CSC 648").
    // LEFT JOINs so topic-only listings (no course) still show up, with course = NULL.
    // Comparisons are case-insensitive by default in MySQL 8, so no LOWER() needed.
    //
    // Availability: a listing matches a weekday when one of ITS OWN
    // AVAILABILITY rows still has a date on that weekday, today or later,
    // that is not a blocked date (the tutor's general availability is not a
    // listing time). The first such date is:
    //   - Once:     its date, if it is today or later and on that weekday
    //   - Daily:    the first day with that weekday from today or the start
    //               date (whichever is later); then every 7 days
    //   - Weekly /
    //   Biweekly:   if it repeats on that weekday, the start date plus a whole
    //               number of 7 or 14 days that is today or later
    // and it must not be after the end date. No end date means it keeps repeating.
    const sql = `
        SELECT
            tl.tutor_listing_id AS id,
            tl.title AS title,
            tl.description AS description,
            CONCAT(d.department_abbreviation, ' ', c.course_number) AS course,
            c.course_name AS courseName,
            a.name AS tutorName
        ${PUBLIC_LISTING_JOINS}
        WHERE
            ${PUBLIC_LISTING_CONDITIONS}
            AND
            (
                ? = ''
                OR tl.title LIKE ?
                OR tl.description LIKE ?
                OR a.name LIKE ?
                OR c.course_name LIKE ?
                OR CONCAT(d.department_abbreviation, ' ', c.course_number) LIKE ?
                OR c.course_number LIKE ?
                OR EXISTS (
                    SELECT 1
                    FROM TUTOR_LISTING_TAG tlt
                    JOIN TAG t ON t.tag_id = tlt.tag_id
                    WHERE tlt.tutor_listing_id = tl.tutor_listing_id
                    AND t.tag_name LIKE ?
                )
            )
            AND
            (
                ? = ''
                OR CONCAT(d.department_abbreviation, ' ', c.course_number) = ?
            )
            AND (? = '' OR d.department_name = ?)
            AND (
                ? = ''
                OR tl.session_modality = ?
                OR (? <> 'Both' AND tl.session_modality = 'Both')
            )
            AND (
                ? = -1
                OR EXISTS (
                    SELECT 1
                    FROM (
                        -- For each of the listing's rows: its first date on the
                        -- chosen weekday (today or later), how many days apart
                        -- those dates are, and its last possible date.
                        SELECT
                            CASE av.recurrence
                                WHEN 'Once' THEN
                                    IF(av.start_date >= CURDATE() AND WEEKDAY(av.start_date) = ?, av.start_date, NULL)
                                WHEN 'Daily' THEN
                                    DATE_ADD(
                                        GREATEST(av.start_date, CURDATE()),
                                        INTERVAL MOD(? - WEEKDAY(GREATEST(av.start_date, CURDATE())) + 7, 7) DAY
                                    )
                                ELSE
                                    IF(
                                        WEEKDAY(av.start_date) = ?,
                                        DATE_ADD(
                                            av.start_date,
                                            INTERVAL CEIL(
                                                GREATEST(DATEDIFF(CURDATE(), av.start_date), 0)
                                                / IF(av.recurrence = 'Weekly', 7, 14)
                                            ) * IF(av.recurrence = 'Weekly', 7, 14) DAY
                                        ),
                                        NULL
                                    )
                            END AS first_date,
                            IF(av.recurrence = 'Biweekly', 14, 7) AS step_days,
                            IF(av.recurrence = 'Once', av.start_date, COALESCE(av.end_date, '9999-12-31')) AS last_date
                        FROM AVAILABILITY av
                        WHERE av.tutor_listing_id = tl.tutor_listing_id
                    ) occ
                    WHERE occ.first_date IS NOT NULL
                    AND occ.first_date <= occ.last_date
                    -- Blocked dates (campus holidays) are skipped, so at least
                    -- one of the dates must not be blocked. No end date means
                    -- endless dates, which a few holidays can't use up.
                    AND (
                        occ.last_date = '9999-12-31'
                        OR FLOOR(DATEDIFF(occ.last_date, occ.first_date) / occ.step_days) + 1 > (
                            SELECT COUNT(*)
                            FROM BLOCKED_DATE bd
                            WHERE bd.blocked_date BETWEEN occ.first_date AND occ.last_date
                            AND MOD(DATEDIFF(bd.blocked_date, occ.first_date), occ.step_days) = 0
                        )
                    )
                )
            )

        ORDER BY tl.tutor_listing_id;
    `;

    const values = [
        cleanSearch,
        searchPattern, // title
        searchPattern, // description
        searchPattern, // tutor name
        searchPattern, // course name
        searchPattern, // "CSC 648"
        searchPattern, // "648"
        searchPattern, // tag name, e.g. "Exam Prep"
        cleanCourse,
        cleanCourse,
        cleanDepartment,
        cleanDepartment,
        cleanModality,
        cleanModality,
        cleanModality,
        weekday,
        weekday, // Once
        weekday, // Daily
        weekday  // Weekly / Biweekly
    ];

    // execute sql query
    const [rows] = await db.execute(sql, values);

    return rows;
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
            tl.session_length AS sessionLength,
            tl.session_modality AS sessionModality,
            tl.approval_status AS approvalStatus
        ${PUBLIC_LISTING_JOINS}
        WHERE
            tl.tutor_listing_id = ?
            AND ${PUBLIC_LISTING_CONDITIONS}
        LIMIT 1;
    `, [id]);

    return rows[0] || null;
}

module.exports = {
    findAllListings,
    findListingById
};
