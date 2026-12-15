// SQL pieces shared by listing search and tutor search. Each builder returns
// { sql, values } so callers can join conditions with AND and append values
// in the same order.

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

const DAY_NAMES = Object.keys(WEEKDAY_INDEX);

// A LIKE pattern that finds the text anywhere inside a field. In LIKE, % means
// "any text" and _ means "any one character", so those (and the backslash,
// MySQL's default LIKE escape character) are escaped to match only themselves.
function containsPattern(text) {
    return `%${text.replace(/[\\%_]/g, "\\$&")}%`;
}

// Course codes may be entered with or without spaces or hyphens.
// Keep ordinary text searches unchanged and escape LIKE wildcards.
function courseCodePattern(text) {
    return containsPattern(text.replace(/[\s-]+/g, ""));
}

// "column IN (?, ?, ...)" for a non-empty list of values
function inList(column, values) {
    return {
        sql: `${column} IN (${values.map(() => "?").join(", ")})`,
        values: [...values],
    };
}

// Session modality filter. A row offered "Both" ways matches any chosen
// modality other than "Both" itself.
function modalityCondition(column, modalities) {
    const { sql, values } = inList(column, modalities);
    const anySingleMode = modalities.some((modality) => modality !== "Both");

    return {
        sql: anySingleMode ? `(${sql} OR ${column} = 'Both')` : sql,
        values,
    };
}

// True when one of the AVAILABILITY rows picked by rowCondition (written
// against the alias av) still has a date on the weekday, today or later,
// that is not a blocked date. The first such date of a row is:
//   - Once:     its date, if it is today or later and on that weekday
//   - Daily:    the first day with that weekday from today or the start
//               date (whichever is later); then every 7 days
//   - Weekly /
//   Biweekly:   if it repeats on that weekday, the start date plus a whole
//               number of 7 or 14 days that is today or later
// and it must not be after the end date. No end date means it keeps repeating.
//
// The weekday is a number from WEEKDAY_INDEX, never user text, so it is
// written into the SQL directly.
function availableOnWeekdaySql(weekday, rowCondition) {
    if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) {
        throw new Error(`Invalid weekday: ${weekday}`);
    }

    return `EXISTS (
        SELECT 1
        FROM (
            -- For each row: its first date on the weekday (today or later),
            -- how many days apart those dates are, and its last possible date.
            SELECT
                CASE av.recurrence
                    WHEN 'Once' THEN
                        IF(av.start_date >= CURDATE() AND WEEKDAY(av.start_date) = ${weekday}, av.start_date, NULL)
                    WHEN 'Daily' THEN
                        DATE_ADD(
                            GREATEST(av.start_date, CURDATE()),
                            INTERVAL MOD(${weekday} - WEEKDAY(GREATEST(av.start_date, CURDATE())) + 7, 7) DAY
                        )
                    ELSE
                        IF(
                            WEEKDAY(av.start_date) = ${weekday},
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
            WHERE ${rowCondition}
        ) occ
        WHERE occ.first_date IS NOT NULL
        AND occ.first_date <= occ.last_date
        -- Blocked dates (campus holidays) are skipped, so at least one of
        -- the dates must not be blocked. No end date means endless dates,
        -- which a few holidays can't use up.
        AND (
            occ.last_date = '9999-12-31'
            OR FLOOR(DATEDIFF(occ.last_date, occ.first_date) / occ.step_days) + 1 > (
                SELECT COUNT(*)
                FROM BLOCKED_DATE bd
                WHERE bd.blocked_date BETWEEN occ.first_date AND occ.last_date
                AND MOD(DATEDIFF(bd.blocked_date, occ.first_date), occ.step_days) = 0
            )
        )
    )`;
}

// Matches when the rows are available on any of the chosen day names
function availableOnAnyDayCondition(dayNames, rowCondition) {
    const checks = dayNames.map(
        (day) => availableOnWeekdaySql(WEEKDAY_INDEX[day], rowCondition)
    );

    return { sql: `(${checks.join(" OR ")})`, values: [] };
}

// A SELECT expression giving the day names the rows are available on,
// comma-separated in Monday ... Sunday order ('' when none). It uses the
// same check as the day filter, so a shown day always matches that filter.
function availableDaysSelect(rowCondition) {
    const days = DAY_NAMES.map(
        (day) => `IF(${availableOnWeekdaySql(WEEKDAY_INDEX[day], rowCondition)}, '${day}', NULL)`
    );

    return `CONCAT_WS(',', ${days.join(", ")})`;
}

// Turns the comma-separated string from availableDaysSelect into an array
function splitAvailableDays(value) {
    return value ? value.split(",") : [];
}

module.exports = {
    containsPattern,
    courseCodePattern,
    inList,
    modalityCondition,
    availableOnAnyDayCondition,
    availableDaysSelect,
    splitAvailableDays,
};
