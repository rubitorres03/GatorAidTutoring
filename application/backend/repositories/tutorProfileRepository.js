const db = require("../db");
const { runAsTransaction } = require("./runAsTransaction");
const {
    getSelectedIds,
    replaceSelections,
} = require("./courseTagSelectionRepository");
const {
    containsPattern,
    courseCodePattern,
    inList,
    modalityCondition,
    availableOnAnyDayCondition,
    availableDaysSelect,
    splitAvailableDays,
} = require("./searchFilters");

// Only tutor profiles the public may see: the tutor profile is Approved and
// its account is Active.
const PUBLIC_TUTOR_JOINS = `
         FROM TUTOR_PROFILE tp
         JOIN ACCOUNT a ON a.account_id = tp.account_id
`;

const PUBLIC_TUTOR_CONDITIONS = `
           tp.approval_status = 'Approved'
           AND a.account_status = 'Active'
`;

// The public columns shown for a tutor. The email address, the account
// profile bio and the courses and tags picked on the account profile (the
// student side) stay private.
const PUBLIC_TUTOR_COLUMNS = `
         a.account_id, a.name, a.major,
         tp.tutor_profile_bio, tp.session_modality,
         a.profile_picture IS NOT NULL AS has_profile_picture
`;

// The tutor's general availability: AVAILABILITY rows not tied to a listing
const TUTOR_AVAILABILITY_ROWS =
    "av.tutor_account_id = tp.account_id AND av.tutor_listing_id IS NULL";

async function findMyTutorProfile(accountId) {
    const [rows] = await db.execute(
        `SELECT account_id, tutor_profile_bio, session_modality,
                approval_status, reviewed_date, rejection_reason
         FROM TUTOR_PROFILE
         WHERE account_id = ?`,
        [accountId]
    );

    if (!rows.length) return null;

    const [courseIds, tagIds] = await Promise.all([
        getSelectedIds("tutorCourses", accountId),
        getSelectedIds("tutorTags", accountId),
    ]);

    return {
        ...rows[0],
        course_ids: courseIds,
        tag_ids: tagIds,
    };
}

async function insertTutorProfile(accountId, profile) {
    await runAsTransaction(async (connection) => {
        const [accounts] = await connection.execute(
            `SELECT role
             FROM ACCOUNT
             WHERE account_id = ? AND account_status = 'Active'
             FOR UPDATE`,
            [accountId]
        );

        if (!accounts.length || accounts[0].role !== "Student") {
            const error = new Error("Only active students can apply to tutor.");
            error.status = 403;
            throw error;
        }

        const [existing] = await connection.execute(
            "SELECT account_id FROM TUTOR_PROFILE WHERE account_id = ?",
            [accountId]
        );

        if (existing.length) {
            const error = new Error("You already have a tutor profile.");
            error.status = 409;
            throw error;
        }

        await connection.execute(
            `INSERT INTO TUTOR_PROFILE
             (account_id, tutor_profile_bio, session_modality, approval_status)
             VALUES (?, ?, ?, 'Pending')`,
            [
                accountId,
                profile.tutor_profile_bio,
                profile.session_modality,
            ]
        );

        await replaceSelections(connection, "tutorCourses", accountId, profile.course_ids);
        await replaceSelections(connection, "tutorTags", accountId, profile.tag_ids);
    });

    return {
        account_id: accountId,
        tutor_profile_bio: profile.tutor_profile_bio,
        session_modality: profile.session_modality,
        approval_status: "Pending",
        course_ids: profile.course_ids,
        tag_ids: profile.tag_ids,
    };
}

function errorWithStatus(message, status) {
    const error = new Error(message);
    error.status = status;
    return error;
}

// Locks an account's tutor profile row until the transaction ends, so two
// saves cannot interleave, and checks that it is Approved. A tutor profile
// is approved once, at creation, so only an Approved tutor profile may be
// changed afterwards. Throws 404 when there is no tutor profile and 403 with
// notApprovedMessage when it is Pending, Rejected or Removed.
async function lockApprovedTutorProfile(connection, accountId, notApprovedMessage) {
    const [rows] = await connection.execute(
        `SELECT approval_status
         FROM TUTOR_PROFILE
         WHERE account_id = ?
         FOR UPDATE`,
        [accountId]
    );

    if (!rows.length) {
        throw errorWithStatus("You do not have a tutor profile.", 404);
    }

    if (rows[0].approval_status !== "Approved") {
        throw errorWithStatus(notApprovedMessage, 403);
    }
}

// Replaces the editable fields of an Approved tutor profile: bio, session
// modality, and its picked courses and tags. The changes are public at once;
// the approval status and reviewer fields are left as they are. Returns the
// updated tutor profile.
async function updateTutorProfile(accountId, profile) {
    await runAsTransaction(async (connection) => {
        await lockApprovedTutorProfile(
            connection,
            accountId,
            "Only an approved tutor profile can be edited."
        );

        await connection.execute(
            `UPDATE TUTOR_PROFILE
             SET tutor_profile_bio = ?, session_modality = ?
             WHERE account_id = ?`,
            [profile.tutor_profile_bio, profile.session_modality, accountId]
        );

        await replaceSelections(connection, "tutorCourses", accountId, profile.course_ids);
        await replaceSelections(connection, "tutorTags", accountId, profile.tag_ids);
    });

    return findMyTutorProfile(accountId);
}

// The public part of a tutor profile, or null unless the tutor profile is
// Approved and its account is Active. Only the public columns are selected
// (see PUBLIC_TUTOR_COLUMNS).
async function findPublicTutorProfile(accountId) {
    const [rows] = await db.execute(
        `SELECT ${PUBLIC_TUTOR_COLUMNS}
         ${PUBLIC_TUTOR_JOINS}
         WHERE tp.account_id = ?
           AND ${PUBLIC_TUTOR_CONDITIONS}
         LIMIT 1`,
        [accountId]
    );

    if (!rows.length) return null;

    const [courses] = await db.execute(
        `SELECT c.course_id,
                CONCAT(d.department_abbreviation, ' ', c.course_number) AS code,
                c.course_name AS name
         FROM TUTOR_PROFILE_COURSE tpc
         JOIN COURSE c ON c.course_id = tpc.course_id
         JOIN DEPARTMENT d ON d.department_id = c.department_id
         WHERE tpc.tutor_account_id = ?
         ORDER BY d.department_abbreviation, c.course_number`,
        [accountId]
    );

    const [tags] = await db.execute(
        `SELECT t.tag_id, t.tag_name AS name, t.tag_category AS category
         FROM TUTOR_PROFILE_TAG tpt
         JOIN TAG t ON t.tag_id = tpt.tag_id
         WHERE tpt.tutor_account_id = ?
         ORDER BY t.tag_category, t.tag_name`,
        [accountId]
    );

    const { has_profile_picture: hasPicture, ...tutor } = rows[0];

    return {
        ...tutor,
        has_profile_picture: Boolean(hasPicture),
        courses,
        tags,
    };
}

// Public tutor profiles matching a search, for result cards. search matches
// the name, major, tutor profile bio, and the courses (code, name or number)
// and tags on the tutor profile. course is one exact course code such as
// "CSC 220". filters.department, filters.modality and filters.availability
// are lists; a tutor matches a filter when it matches any value in its list,
// and an empty list does not filter. Department and course come from the
// courses on the tutor profile; days come from general availability.
async function findPublicTutors(search = "", course = "", filters = {}) {
    const cleanSearch = search.trim();
    const cleanCourse = course.trim();
    const departments = filters.department || [];
    const modalities = filters.modality || [];
    const days = filters.availability || [];

    const searchPattern = containsPattern(cleanSearch);

    const conditions = [
        { sql: PUBLIC_TUTOR_CONDITIONS, values: [] },
        {
            sql: `(
                ? = ''
                OR a.name LIKE ?
                OR a.major LIKE ?
                OR tp.tutor_profile_bio LIKE ?
                OR EXISTS (
                    SELECT 1
                    FROM TUTOR_PROFILE_COURSE tpc
                    JOIN COURSE c ON c.course_id = tpc.course_id
                    JOIN DEPARTMENT d ON d.department_id = c.department_id
                    WHERE tpc.tutor_account_id = tp.account_id
                    AND (
                        c.course_name LIKE ?
                        OR CONCAT(d.department_abbreviation, c.course_number) LIKE ?
                        OR c.course_number LIKE ?
                    )
                )
                OR EXISTS (
                    SELECT 1
                    FROM TUTOR_PROFILE_TAG tpt
                    JOIN TAG t ON t.tag_id = tpt.tag_id
                    WHERE tpt.tutor_account_id = tp.account_id
                    AND t.tag_name LIKE ?
                )
            )`,
            values: [
                cleanSearch,
                searchPattern, // name
                searchPattern, // major
                searchPattern, // tutor profile bio
                searchPattern, // course name
                courseCodePattern(cleanSearch), // course code, spacing optional
                searchPattern, // "648"
                searchPattern, // tag name
            ],
        },
    ];

    if (cleanCourse) {
        conditions.push({
            sql: `EXISTS (
                SELECT 1
                FROM TUTOR_PROFILE_COURSE tpc
                JOIN COURSE c ON c.course_id = tpc.course_id
                JOIN DEPARTMENT d ON d.department_id = c.department_id
                WHERE tpc.tutor_account_id = tp.account_id
                AND CONCAT(d.department_abbreviation, ' ', c.course_number) = ?
            )`,
            values: [cleanCourse],
        });
    }

    if (departments.length) {
        const departmentIn = inList("d.department_name", departments);
        conditions.push({
            sql: `EXISTS (
                SELECT 1
                FROM TUTOR_PROFILE_COURSE tpc
                JOIN COURSE c ON c.course_id = tpc.course_id
                JOIN DEPARTMENT d ON d.department_id = c.department_id
                WHERE tpc.tutor_account_id = tp.account_id
                AND ${departmentIn.sql}
            )`,
            values: departmentIn.values,
        });
    }

    if (modalities.length) {
        conditions.push(modalityCondition("tp.session_modality", modalities));
    }

    if (days.length) {
        conditions.push(availableOnAnyDayCondition(days, TUTOR_AVAILABILITY_ROWS));
    }

    // query() instead of execute(): the number of placeholders changes with
    // the filters, and prepared statements would be cached once per shape
    const [rows] = await db.query(
        `SELECT ${PUBLIC_TUTOR_COLUMNS},
                ${availableDaysSelect(TUTOR_AVAILABILITY_ROWS)} AS available_days
         ${PUBLIC_TUTOR_JOINS}
         WHERE ${conditions.map((condition) => condition.sql).join(" AND ")}
         ORDER BY a.account_id`,
        conditions.flatMap((condition) => condition.values)
    );

    return rows.map((row) => ({
        ...row,
        has_profile_picture: Boolean(row.has_profile_picture),
        available_days: splitAvailableDays(row.available_days),
    }));
}

module.exports = {
    findMyTutorProfile,
    insertTutorProfile,
    lockApprovedTutorProfile,
    updateTutorProfile,
    findPublicTutorProfile,
    findPublicTutors,
};
