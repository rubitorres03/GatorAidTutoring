// Repeating availability, following AVAILABILITY in schema.sql:
// each row is one time range on one date (Once) or a pattern repeating every
// 1, 7, or 14 days (Daily, Weekly, Biweekly) from its start date until its
// optional end date. Dates in BLOCKED_DATE are skipped.
//
// The Create Listing form works with "slots":
//   { startDate, start, end, recurrence, endDate, fromProfile }
// and the data layer uses the schema's column names:
//   { start_date, start_time, end_time, recurrence, end_date }

import { formatDate, formatShortDate, parseDate, toDateString, weekdayName, toMinutes } from "./formatDateTime";

export const RECURRENCES = ["Once", "Daily", "Weekly", "Biweekly"];

// Days between occurrences (0 = only the start date)
const STEP_DAYS = { Once: 0, Daily: 1, Weekly: 7, Biweekly: 14 };

// How far ahead open-ended rows are checked (about one semester)
export const OPEN_ENDED_DAYS = 26 * 7;

export function addDays(date, days) {
    const next = parseDate(date);
    next.setDate(next.getDate() + days);
    return toDateString(next);
}

// Whole days from `a` to `b` (both "YYYY-MM-DD")
export function daysBetween(a, b) {
    return Math.round((parseDate(b) - parseDate(a)) / 86400000);
}

// Calculates an end time on the same date without wrapping into tomorrow.
export function calculateEndTime(start, sessionLength) {
    const length = Number(sessionLength);
    if (!start || !Number.isInteger(length) || length <= 0) {
        return "";
    }
    const total = toMinutes(start) + length;
    if (!Number.isFinite(total) || total >= 24 * 60) {
        return "";
    }
    const hours = String(Math.floor(total / 60)).padStart(2, "0");
    const minutes = String(total % 60).padStart(2, "0");
    return `${hours}:${minutes}`;
}

// Schema row <-> form slot
export function rowToSlot(row, fromProfile = false) {
    return {
        startDate: row.start_date,
        start: row.start_time.slice(0, 5),
        end: row.end_time.slice(0, 5),
        recurrence: row.recurrence,
        endDate: row.end_date || "",
        fromProfile,
    };
}

export function slotToRow(slot) {
    return {
        start_date: slot.startDate,
        start_time: slot.start,
        end_time: slot.end,
        recurrence: slot.recurrence,
        end_date: slot.recurrence === "Once" ? null : slot.endDate || null,
    };
}

// Every date the slot offers between `from` and `to` (inclusive), skipping
// blocked dates. `blocked` is a Set of "YYYY-MM-DD" strings.
export function expandOccurrences(slot, from, to, blocked = new Set()) {
    const step = STEP_DAYS[slot.recurrence] ?? 0;
    const last = step === 0 ? slot.startDate : slot.endDate && slot.endDate < to ? slot.endDate : to;
    const dates = [];

    if (!slot.startDate || slot.startDate > last) {
        return dates;
    }

    // Jump straight to the first occurrence on or after `from`
    let date = slot.startDate;
    if (step > 0 && date < from) {
        date = addDays(date, Math.ceil(daysBetween(date, from) / step) * step);
    }

    while (date <= last) {
        if (date >= from && !blocked.has(date)) {
            dates.push(date);
        }
        if (step === 0) {
            break;
        }
        date = addDays(date, step);
    }

    return dates;
}

// The last date worth checking for a slot: its end date, its only date,
// or OPEN_ENDED_DAYS after `from` for a pattern with no end.
export function lastCheckedDate(slot, from) {
    if (slot.recurrence === "Once") {
        return slot.startDate;
    }
    return slot.endDate || addDays(from > slot.startDate ? from : slot.startDate, OPEN_ENDED_DAYS);
}

// Copies the tutor's general availability into listing slots. Repeating
// rows keep repeating; their start date moves forward to the next
// occurrence on or after today, keeping the same weekday and two-week rhythm.
// Rows that have already ended are left out.
export function importProfileRows(general, today) {
    const slots = [];

    general.forEach((row) => {
        const slot = rowToSlot(row, true);
        const [next] = expandOccurrences(slot, today, lastCheckedDate(slot, today));

        if (next) {
            slots.push({ ...slot, startDate: next });
        }
    });

    return slots;
}

// "Weekly on Wednesdays" style label for the Repeats dropdown
export function recurrenceLabel(recurrence, startDate) {
    const day = startDate ? `${weekdayName(startDate)}s` : "the start date's weekday";

    switch (recurrence) {
        case "Daily":
            return "Every day";
        case "Weekly":
            return `Weekly on ${day}`;
        case "Biweekly":
            return `Every 2 weeks on ${day}`;
        default:
            return "Does not repeat";
    }
}

// Human-readable date pattern, e.g. "Weekly on Wednesdays, Nov 18 – Dec 16"
export function describeDates(slot) {
    if (slot.recurrence === "Once") {
        return formatDate(slot.startDate);
    }

    const range = slot.endDate
        ? `${formatShortDate(slot.startDate)} – ${formatShortDate(slot.endDate)}`
        : `from ${formatShortDate(slot.startDate)}, no end date`;

    return `${recurrenceLabel(slot.recurrence, slot.startDate)}, ${range}`;
}
