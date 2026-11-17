// Turns a tutor's general (profile) availability into dated time slots
// for a Tutor Listing.
//
// Why: listing AVAILABILITY rows must use specific dates
// (chk_availability_listing_uses_date in schema.sql), but profile
// availability is usually recurring ("every Monday 2-5 PM"). So each
// recurring day is expanded into the actual dates in the next few weeks.

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// "2026-11-16" -> local Date (not UTC, so the weekday is right)
function parseDate(text) {
    const [year, month, day] = text.split("-").map(Number);
    return new Date(year, month - 1, day);
}

// Date -> "2026-11-16"
function formatDate(date) {
    return date.toLocaleDateString("en-CA");
}

// "14:00:00" or "14:00" -> "14:00" (what <input type="time"> uses)
function shortTime(time) {
    return time.slice(0, 5);
}

// general: [{ available_day, available_date, start_time, end_time }]
// today:   "YYYY-MM-DD"
// Returns: [{ date, start, end, fromProfile: true }] sorted by date and time
export function profileAvailabilityToSlots(general, today, weeks = 2) {
    const start = parseDate(today);
    const end = new Date(start);
    end.setDate(end.getDate() + weeks * 7 - 1);
    const lastDate = formatDate(end);

    const slots = [];

    general.forEach((row) => {
        const times = { start: shortTime(row.start_time), end: shortTime(row.end_time), fromProfile: true };

        // A specific date: keep it if it's inside the window
        if (row.available_date) {
            if (row.available_date >= today && row.available_date <= lastDate) {
                slots.push({ date: row.available_date, ...times });
            }
            return;
        }

        // A recurring day: add every matching date in the window
        for (let day = new Date(start); day <= end; day.setDate(day.getDate() + 1)) {
            if (WEEKDAYS[day.getDay()] === row.available_day) {
                slots.push({ date: formatDate(day), ...times });
            }
        }
    });

    return slots.sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
}
