const db = require("../db");

// Every course, with its department code (e.g. "CSC 648"), for form pickers.
async function listCourses() {
    const [courses] = await db.execute(
        `SELECT c.course_id,
                CONCAT(d.department_abbreviation, ' ', c.course_number) AS code,
                c.course_name AS name
         FROM COURSE c
         JOIN DEPARTMENT d ON d.department_id = c.department_id
         ORDER BY d.department_abbreviation, c.course_number`
    );

    return courses;
}

// Every tag, grouped by category, for form pickers.
async function listTags() {
    const [tags] = await db.execute(
        `SELECT tag_id, tag_name AS name, tag_category AS category
         FROM TAG
         ORDER BY tag_category, tag_name`
    );

    return tags;
}

// How many of the given course IDs exist. Callers compare the result with
// the number of IDs submitted to detect unknown courses.
async function countExistingCourses(courseIds) {
    if (!courseIds.length) return 0;

    const [rows] = await db.query(
        "SELECT COUNT(*) AS count FROM COURSE WHERE course_id IN (?)",
        [courseIds]
    );

    return Number(rows[0].count);
}

// The tags with the given IDs and their categories. Unknown IDs are simply
// missing from the result.
async function findTagsByIds(tagIds) {
    if (!tagIds.length) return [];

    const [rows] = await db.query(
        "SELECT tag_id, tag_category FROM TAG WHERE tag_id IN (?)",
        [tagIds]
    );

    return rows;
}

async function listDepartments() {
    const [rows] = await db.execute(
        `SELECT department_id, department_abbreviation, department_name
         FROM DEPARTMENT
         ORDER BY department_name, department_abbreviation`
    );
    return rows;
}

module.exports = {
    listDepartments,
    listCourses,
    listTags,
    countExistingCourses,
    findTagsByIds,
};
