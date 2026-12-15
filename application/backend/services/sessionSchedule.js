// Date stepping for AVAILABILITY rows. A row is one time range on its start
// date (Once) or a pattern repeating every 1, 7 or 14 days (Daily, Weekly,
// Biweekly) from its start date up to its optional end date. A listing's
// rows are each exactly one session long, so every date a listing row
// produces is one session of that listing.
//
// Dates here are YYYY-MM-DD text. They are turned into whole day numbers
// for arithmetic, so the server's time zone never shifts a date.

const RECURRENCE_STEP_DAYS = { Once: 0, Daily: 1, Weekly: 7, Biweekly: 14 };
const MS_PER_DAY = 24 * 60 * 60 * 1000;

// A YYYY-MM-DD date as a whole number of days.
function dayNumber(isoDate) {
    const [year, month, day] = isoDate.split("-").map(Number);
    return Date.UTC(year, month - 1, day) / MS_PER_DAY;
}

// The YYYY-MM-DD date of a day number.
function isoDate(day) {
    return new Date(day * MS_PER_DAY).toISOString().slice(0, 10);
}

function addDays(date, days) {
    return isoDate(dayNumber(date) + days);
}

// Whether a row produces the given day number.
function occursOnDay(row, day) {
    const first = dayNumber(row.start_date);
    const step = RECURRENCE_STEP_DAYS[row.recurrence];

    if (day < first) return false;
    if (row.end_date && day > dayNumber(row.end_date)) return false;
    if (step === 0) return day === first;
    return (day - first) % step === 0;
}

// Whether a row produces the given YYYY-MM-DD date.
function occursOn(row, date) {
    return occursOnDay(row, dayNumber(date));
}

// The last date a row produces, or null when it repeats with no end date.
// The end date itself is not always on the pattern (a Weekly row may end on
// any weekday), so this steps back to the last date that is.
function lastOccurrence(row) {
    const step = RECURRENCE_STEP_DAYS[row.recurrence];

    if (step === 0) return row.start_date;
    if (!row.end_date) return null;

    const first = dayNumber(row.start_date);
    const span = dayNumber(row.end_date) - first;
    return isoDate(first + Math.floor(span / step) * step);
}

// How to change a row so it no longer produces `date`, which must be one of
// its dates. Returns one of:
//   { action: "delete" }                     the row had only that date
//   { action: "update", start_date }         it was the first date
//   { action: "update", end_date }           it was the last date
//   { action: "split", end_date, next }      it was a date in the middle:
//       the row ends the day before, and `next` is a new row with the same
//       times and recurrence that starts on the following date of the
//       pattern and keeps the original end date
function planDateRemoval(row, date) {
    const step = RECURRENCE_STEP_DAYS[row.recurrence];
    const isFirst = date === row.start_date;
    const isLast = date === lastOccurrence(row);

    if (step === 0 || (isFirst && isLast)) {
        return { action: "delete" };
    }

    if (isFirst) {
        return { action: "update", start_date: addDays(date, step) };
    }

    if (isLast) {
        return { action: "update", end_date: addDays(date, -1) };
    }

    return {
        action: "split",
        end_date: addDays(date, -1),
        next: {
            start_date: addDays(date, step),
            end_date: row.end_date,
        },
    };
}

module.exports = {
    RECURRENCE_STEP_DAYS,
    dayNumber,
    addDays,
    occursOnDay,
    occursOn,
    lastOccurrence,
    planDateRemoval,
};
