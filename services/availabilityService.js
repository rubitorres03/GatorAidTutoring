const {
    findGeneralAvailability,
    replaceGeneralAvailability,
    hasTutorProfile,
} = require("../repositories/availabilityRepository");
const { badRequest } = require("./validation");

const RECURRENCE_STEP_DAYS = { Once: 0, Daily: 1, Weekly: 7, Biweekly: 14 };
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
// Tutoring times run from 9:00 AM to 7:00 PM in 15-minute steps.
const EARLIEST_TIME = "09:00";
const LATEST_TIME = "19:00";
const TIME_STEP_MINUTES = 15;
const US_DATE_PATTERN = /^(\d{2})\/(\d{2})\/(\d{4})$/;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

// Converts MM/DD/YYYY to the database's YYYY-MM-DD, or null when the text is
// not a real calendar date (for example 02/30/2026).
function usDateToIso(text) {
    const match = typeof text === "string" && US_DATE_PATTERN.exec(text);
    if (!match) return null;

    const [, month, day, year] = match.map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));

    if (date.getUTCFullYear() !== year ||
        date.getUTCMonth() !== month - 1 ||
        date.getUTCDate() !== day) {
        return null;
    }

    return `${match[3]}-${match[1]}-${match[2]}`;
}

// A YYYY-MM-DD date as a whole number of days, so dates can be compared and
// stepped through with plain arithmetic.
function dayNumber(isoDate) {
    const [year, month, day] = isoDate.split("-").map(Number);
    return Date.UTC(year, month - 1, day) / MS_PER_DAY;
}

// Checks one submitted time range and returns it ready to save. position is
// its 1-based place in the list, used in error messages.
function cleanSlot(slot, position) {
    const label = `Time range ${position}`;

    if (!slot || typeof slot !== "object" || Array.isArray(slot)) {
        throw badRequest(`${label} is not valid.`);
    }

    const startDate = usDateToIso(slot.start_date);

    if (!startDate) {
        throw badRequest(`${label}: start_date must be a real date written as MM/DD/YYYY.`);
    }

    const isTime = (value) => typeof value === "string" && TIME_PATTERN.test(value);

    if (!isTime(slot.start_time) || !isTime(slot.end_time)) {
        throw badRequest(`${label}: times must be written as HH:MM, from 00:00 to 23:59.`);
    }

    // Zero-padded HH:MM text sorts the same as the time it names, so plain
    // string comparison is enough here.
    if (slot.start_time < EARLIEST_TIME || slot.end_time > LATEST_TIME) {
        throw badRequest(`${label}: times must be between 9:00 AM and 7:00 PM.`);
    }

    const onStep = (time) => Number(time.slice(3)) % TIME_STEP_MINUTES === 0;

    if (!onStep(slot.start_time) || !onStep(slot.end_time)) {
        throw badRequest(`${label}: times must be in 15-minute steps (for example 9:00, 9:15, 9:30).`);
    }

    if (slot.end_time <= slot.start_time) {
        throw badRequest(`${label}: the end time must be after the start time.`);
    }

    if (typeof slot.recurrence !== "string" || !Object.hasOwn(RECURRENCE_STEP_DAYS, slot.recurrence)) {
        throw badRequest(`${label}: recurrence must be Once, Daily, Weekly or Biweekly.`);
    }

    // A one-time range happens on its start date only, so any end date sent
    // with it is ignored (the database does not allow one).
    let endDate = null;
    const hasEndDate = slot.end_date !== undefined && slot.end_date !== null && slot.end_date !== "";

    if (slot.recurrence !== "Once" && hasEndDate) {
        endDate = usDateToIso(slot.end_date);

        if (!endDate) {
            throw badRequest(`${label}: end_date must be a real date written as MM/DD/YYYY.`);
        }

        if (endDate < startDate) {
            throw badRequest(`${label}: the end date cannot be before the start date.`);
        }
    }

    return {
        start_date: startDate,
        start_time: slot.start_time,
        end_time: slot.end_time,
        recurrence: slot.recurrence,
        end_date: endDate,
    };
}

// Whether a time range happens on the given day number.
function occursOn(slot, day) {
    const first = dayNumber(slot.start_date);
    const step = RECURRENCE_STEP_DAYS[slot.recurrence];

    if (day < first) return false;
    if (slot.end_date && day > dayNumber(slot.end_date)) return false;
    if (step === 0) return day === first;
    return (day - first) % step === 0;
}

// Whether two time ranges ever happen on the same date at overlapping times.
// Ranges that only touch (one ends at 10:00, the next starts at 10:00) do not
// overlap. Repeating ranges fall on a pattern that repeats every 14 days at
// most, so checking 14 days from the later start date covers every case.
function slotsOverlap(a, b) {
    if (!(a.start_time < b.end_time && b.start_time < a.end_time)) {
        return false;
    }

    const firstShared = Math.max(dayNumber(a.start_date), dayNumber(b.start_date));

    for (let day = firstShared; day < firstShared + 14; day += 1) {
        if (occursOn(a, day) && occursOn(b, day)) return true;
    }

    return false;
}

// The logged-in tutor's general availability, past rows included, or a 404
// when the account has no tutor profile.
async function getMyGeneralAvailability(accountId) {
    if (!await hasTutorProfile(accountId)) {
        const error = new Error("You do not have a tutor profile.");
        error.status = 404;
        throw error;
    }

    return findGeneralAvailability(accountId);
}

// Replaces all of the logged-in tutor's general availability. Every time
// range is checked first, and ranges that overlap each other are refused,
// so nothing is saved unless the whole list is valid.
async function saveMyGeneralAvailability(accountId, data) {
    const slots = data?.availability;

    if (!Array.isArray(slots)) {
        throw badRequest("Send availability as a list of time ranges.");
    }

    const cleaned = slots.map((slot, index) => cleanSlot(slot, index + 1));

    for (let i = 0; i < cleaned.length; i += 1) {
        for (let j = i + 1; j < cleaned.length; j += 1) {
            if (slotsOverlap(cleaned[i], cleaned[j])) {
                throw badRequest(`Time ranges ${i + 1} and ${j + 1} overlap.`);
            }
        }
    }

    return replaceGeneralAvailability(accountId, cleaned);
}

module.exports = {
    getMyGeneralAvailability,
    saveMyGeneralAvailability,
    // Exported for unit tests
    usDateToIso,
    slotsOverlap,
};
