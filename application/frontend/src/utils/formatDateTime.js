// Shared date and time formatting for the listing form and dashboards.
// Dates are "YYYY-MM-DD" and times "HH:MM", the formats <input type="date">
// and <input type="time"> use and the mock data stores.

// "2026-11-16" -> local Date (not UTC, so the weekday is right)
export function parseDate(text) {
    const [year, month, day] = text.split("-").map(Number);
    return new Date(year, month - 1, day);
}

// Date -> "2026-11-16"
export function toDateString(date) {
    return date.toLocaleDateString("en-CA");
}

// Today's date as "YYYY-MM-DD"
export function getToday() {
    return toDateString(new Date());
}

// "14:30" or "14:30:00" -> 870 minutes after midnight
export function toMinutes(time) {
    const [hours, minutes] = time.split(":").map(Number);
    return hours * 60 + minutes;
}

// "2026-11-20" -> "Fri, Nov 20, 2026"
export function formatDate(date, options = { weekday: "short", month: "short", day: "numeric", year: "numeric" }) {
    if (!date) {
        return "No date";
    }

    return parseDate(date).toLocaleDateString(undefined, options);
}

// "2026-11-20" -> "Nov 20"
export function formatShortDate(date) {
    return formatDate(date, { month: "short", day: "numeric" });
}

// "2026-11-20" -> "Friday"
export function weekdayName(date) {
    return formatDate(date, { weekday: "long" });
}

// "14:30" -> "2:30 PM"
export function formatTime(time) {
    if (!time) {
        return "--";
    }

    const [hours, minutes] = time.split(":").map(Number);
    return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString(undefined, {
        hour: "numeric",
        minute: "2-digit",
    });
}

// Start time + length in minutes -> end time "HH:MM" (same day)
export function addMinutes(time, minutes) {
    const total = toMinutes(time) + minutes;
    const hours = String(Math.floor(total / 60) % 24).padStart(2, "0");
    return `${hours}:${String(total % 60).padStart(2, "0")}`;
}
