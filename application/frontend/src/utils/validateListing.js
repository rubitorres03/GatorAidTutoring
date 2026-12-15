// Checks a Tutor Listing before it is submitted.
// Returns an object of error messages keyed by field name;
// an empty object means the listing is valid.
//
// Rules:
//   - title and description are nonempty
//   - the listing covers Courses (one listing per course) OR Subject topics
//   - the Course is one on the tutor's profile; modality fits the profile's
//   - session length is a positive number of minutes
//   - at least one time range, offered once or repeating daily, weekly, or
//     every two weeks until an optional end date; end time is start time plus session length on the same day;
//     ranges must not overlap on any date they share; blocked dates offer nothing
// Max lengths match the TUTOR_LISTING columns in backend/db/schema.sql.

import { formatDate, toMinutes } from "./formatDateTime";
import { expandOccurrences, lastCheckedDate } from "./listingAvailability";

export const TITLE_MAX = 100;
export const DESCRIPTION_MAX = 600;

// Which error keys belong to which step of the Create Listing wizard
// (0 = Listing Details, 1 = Services, 2 = Session Format, 3 = Availability)
export const STEP_FIELDS = [
    ["title", "description"],
    ["course", "topic"],
    ["sessionLength", "modality"],
    ["times", "timeSlots"],
];

// Keeps only the errors for one step
export function errorsForStep(errors, step) {
    const fields = STEP_FIELDS[step] || [];
    return Object.fromEntries(Object.entries(errors).filter(([key]) => fields.includes(key)));
}

// blockedDates: [{ blocked_date, reason }] from BLOCKED_DATE
export function validateListing(form, tutor, today, blockedDates = []) {
    const errors = {};

    // Title and description
    const title = form.title.trim();
    const description = form.description.trim();

    if (!title) {
        errors.title = "Enter a title for the listing.";
    } else if (title.length > TITLE_MAX) {
        errors.title = `Keep the title to ${TITLE_MAX} characters or fewer.`;
    }

    if (!description) {
        errors.description = "Describe the tutoring you're offering.";
    } else if (description.length > DESCRIPTION_MAX) {
        errors.description = `Keep the description to ${DESCRIPTION_MAX} characters or fewer.`;
    }

    // Courses or topics, depending on which one the tutor chose.
    // Each selected course becomes its own listing when submitted.
    if (form.coverType === "course") {
        if (form.courseIds.length === 0) {
            errors.course = "Choose at least one course.";
        } else if (form.courseIds.some((id) => !tutor.course_ids.includes(id))) {
            errors.course = "Choose courses from your tutor profile.";
        }
    }

    if (form.coverType === "topic" && form.topicIds.length === 0) {
        errors.topic = "Choose at least one topic.";
    }

    // Session details
    const sessionLength = Number(form.sessionLength);

    if (!Number.isInteger(sessionLength) || sessionLength <= 0) {
        errors.sessionLength = "Choose a session length.";
    }

    if (!form.modality) {
        errors.modality = "Choose how sessions take place.";
    } else if (tutor.session_modality !== "Both" && form.modality !== tutor.session_modality) {
        errors.modality = `Your tutor profile is ${tutor.session_modality} only.`;
    }

    // Availability: one-time or repeating time ranges
    if (form.times.length === 0) {
        errors.times = "Add at least one date and time.";
    }

    const blockedReasons = new Map(blockedDates.map((row) => [row.blocked_date, row.reason]));
    const blocked = new Set(blockedReasons.keys());

    const timeErrors = form.times.map((slot) => {
        if (!slot.startDate || !slot.start) {
            return "Fill in the start date and start time.";
        }
        if (toMinutes(slot.start) + sessionLength >= 24 * 60) {
            return "A session cannot reach or extend past midnight.";
        }
        if (!slot.end) {
            return "Choose a valid session length and start time.";
        }
        if (toMinutes(slot.start) < toMinutes("09:00") || toMinutes(slot.end) > toMinutes("19:00")) {
            return "Tutoring times must be between 9:00 AM and 7:00 PM.";
        }
        if (slot.fromProfile && slot.profileEnd && toMinutes(slot.end) > toMinutes(slot.profileEnd)) {
            return "This session is longer than the imported profile time. Choose a shorter session or adjust the time.";
        }
        if (slot.startDate < today) {
            return "Pick a start date that hasn't passed.";
        }
        if (slot.recurrence === "Once" && slot.endDate) {
            return "A one-time date can't have an end date.";
        }
        if (slot.endDate && slot.endDate < slot.startDate) {
            return "The end date can't be before the start date.";
        }
        if (toMinutes(slot.end) <= toMinutes(slot.start)) {
            return "End time must be after the start time.";
        }
        if (sessionLength > 0 && toMinutes(slot.end) - toMinutes(slot.start) !== sessionLength) {
            return `This range must be exactly ${sessionLength} minutes.`;
        }
        if (slot.recurrence === "Once" && blocked.has(slot.startDate)) {
            return `${formatDate(slot.startDate)} is blocked (${blockedReasons.get(slot.startDate)}). Pick another date.`;
        }
        if (expandOccurrences(slot, slot.startDate, lastCheckedDate(slot, today), blocked).length === 0) {
            return "Every date in this range is blocked. Pick other dates.";
        }
        return "";
    });

    // Two ranges overlap when they share a date and, on that date, each starts
    // before the other ends. Repeating ranges are expanded into their dates
    // (open-ended ones about a semester ahead) to find a shared date.
    const invalidTimes = timeErrors.map(Boolean);
    form.times.forEach((a, i) => {
        form.times.forEach((b, j) => {
            if (j <= i || invalidTimes[i] || invalidTimes[j]) {
                return;
            }

            const timesOverlap = toMinutes(a.start) < toMinutes(b.end) && toMinutes(b.start) < toMinutes(a.end);
            if (!timesOverlap) {
                return;
            }

            const from = a.startDate > b.startDate ? a.startDate : b.startDate;
            const lastA = lastCheckedDate(a, today);
            const lastB = lastCheckedDate(b, today);
            const to = lastA < lastB ? lastA : lastB;

            const datesA = new Set(expandOccurrences(a, from, to, blocked));
            const shared = expandOccurrences(b, from, to, blocked).find((date) => datesA.has(date));

            if (shared && !timeErrors[j]) {
                timeErrors[j] = `Overlaps with time #${i + 1} on ${formatDate(shared)}.`;
            }
        });
    });

    if (timeErrors.some(Boolean)) {
        errors.timeSlots = timeErrors;
    }

    return errors;
}
