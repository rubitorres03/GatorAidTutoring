// The logged-in tutor's general availability (AVAILABILITY rows with no
// listing), from the backend API at /api/me/availability.
//
// The API writes dates as MM/DD/YYYY; the forms use YYYY-MM-DD, the format of
// <input type="date">. These functions convert between the two, so callers
// only ever see YYYY-MM-DD. Times are HH:MM on both sides.

// "12/16/2026" -> "2026-12-16"
function usToIso(date) {
    if (!date) return null;
    const [month, day, year] = date.split("/");
    return `${year}-${month}-${day}`;
}

// "2026-12-16" -> "12/16/2026"
function isoToUs(date) {
    if (!date) return null;
    const [year, month, day] = date.split("-");
    return `${month}/${day}/${year}`;
}

function fromApi(row) {
    return {
        availability_id: row.availability_id,
        start_date: usToIso(row.start_date),
        start_time: row.start_time,
        end_time: row.end_time,
        recurrence: row.recurrence,
        end_date: usToIso(row.end_date),
    };
}

// The tutor's general availability, past rows included, or null when the
// account has no tutor profile (404) or nobody is logged in (401).
// Any other failure throws, so an outage is not mistaken for "no profile".
export async function getMyGeneralAvailability() {
    const response = await fetch("/api/me/availability", { credentials: "include" });

    if (response.status === 401 || response.status === 404) {
        return null;
    }

    if (!response.ok) {
        throw new Error("Could not load your availability.");
    }

    const { availability } = await response.json();
    return availability.map(fromApi);
}

// Replaces all of the tutor's general availability with `slots`
// ({ start_date, start_time, end_time, recurrence, end_date }, dates as
// YYYY-MM-DD) and returns the saved rows. Nothing is saved unless every slot
// is valid; the server's reason (for example an overlap, or a time outside
// 9:00 AM to 7:00 PM) is thrown as the error message.
export async function saveMyGeneralAvailability(slots) {
    const response = await fetch("/api/me/availability", {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            availability: slots.map((slot) => ({
                start_date: isoToUs(slot.start_date),
                start_time: slot.start_time,
                end_time: slot.end_time,
                recurrence: slot.recurrence,
                end_date: slot.recurrence === "Once" ? null : isoToUs(slot.end_date),
            })),
        }),
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(result.error || "Could not save availability.");
    }

    return result.availability.map(fromApi);
}
