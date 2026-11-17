const db = require("../db");

async function findAllListings(search = "", course = "", filters = {}) {
    // remove extra spaces from user input
    const cleanSearch = search.trim();
    const cleanCourse = course.trim();
    const cleanDepartment = (filters.department || "").trim();
    const cleanModality = (filters.modality || "").trim();
    const cleanAvailability = (filters.availability || "").trim();

    // make it so search text can be found anywhere inside the searched fields
    const searchPattern = `%${cleanSearch}%`;

    // course = the listing's Course, shown as "<DEPT> <NUMBER>" (e.g. "CSC 648").
    // LEFT JOINs so topic-only listings (no course) still show up, with course = NULL.
    // Comparisons are case-insensitive by default in MySQL 8, so no LOWER() needed.
    const sql = `
        SELECT
            tl.tutor_listing_id AS id,
            tl.title AS title,
            tl.description AS description,
            CONCAT(d.department_abbreviation, ' ', c.course_number) AS course,
            c.course_name AS courseName,
            a.name AS tutorName
        FROM TUTOR_LISTING tl
        JOIN ACCOUNT a ON a.account_id = tl.tutor_account_id
        LEFT JOIN COURSE c ON c.course_id = tl.course_id
        LEFT JOIN DEPARTMENT d ON d.department_id = c.department_id

        WHERE
            tl.approval_status = 'Approved'
            AND
            (
                ? = ''
                OR tl.title LIKE ?
                OR tl.description LIKE ?
                OR a.name LIKE ?
                OR c.course_name LIKE ?
                OR CONCAT(d.department_abbreviation, ' ', c.course_number) LIKE ?
                OR c.course_number LIKE ?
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
                ? = ''
                OR EXISTS (
                    SELECT 1
                    FROM AVAILABILITY av
                    WHERE av.tutor_account_id = tl.tutor_account_id
                    AND (
                        av.tutor_listing_id = tl.tutor_listing_id
                        OR av.tutor_listing_id IS NULL
                    )
                    AND DAYNAME(av.start_date) = ?
                    AND (
                        (
                            av.recurrence IN ('Weekly', 'Biweekly', 'Daily')
                            AND av.start_date <= CURDATE()
                            AND (
                                av.end_date IS NULL
                                OR av.end_date >= CURDATE()
                            )
                        )
                        OR (
                            av.recurrence = 'Once'
                            AND av.start_date >= CURDATE()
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
        cleanCourse,
        cleanCourse,
        cleanDepartment,
        cleanDepartment,
        cleanModality,
        cleanModality,
        cleanModality,
        cleanAvailability,
        cleanAvailability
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
        FROM TUTOR_LISTING tl
        JOIN ACCOUNT a
            ON a.account_id = tl.tutor_account_id
        LEFT JOIN COURSE c
            ON c.course_id = tl.course_id
        LEFT JOIN DEPARTMENT d
            ON d.department_id = c.department_id
        WHERE
            tl.tutor_listing_id = ?
            AND tl.approval_status = 'Approved'
        LIMIT 1;
    `, [id]);

    return rows[0] || null;
}

module.exports = {
    findAllListings,
    findListingById
};
