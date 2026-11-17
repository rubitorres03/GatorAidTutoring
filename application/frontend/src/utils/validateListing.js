// Checks a Tutor Listing before it is submitted.
// Returns an object of error messages keyed by field name;
// an empty object means the listing is valid.
//
// Rules from the M2 document (Sections 2.2.3, 2.2.4, 5.1.7, 5.1.8):
//   - title and description are nonempty
//   - the listing covers a Course OR a Subject topic
//   - the Course is one on the tutor's profile; modality fits the profile's
//   - session length is a positive number of minutes
//   - at least one dated time range; end is after start; no overlaps on a date
// Max lengths match the TUTOR_LISTING columns in backend/db/schema.sql.

export const TITLE_MAX = 100;
export const DESCRIPTION_MAX = 600;

// "14:30" -> 870 minutes after midnight
function toMinutes(time) {
    const [hours, minutes] = time.split(":").map(Number);
    return hours * 60 + minutes;
}

export function validateListing(form, tutor, today) {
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

    // Course or topic, depending on which one the tutor chose
    if (form.coverType === "course") {
        if (!form.courseId) {
            errors.course = "Choose the course this listing covers.";
        } else if (!tutor.course_ids.includes(Number(form.courseId))) {
            errors.course = "Choose a course from your tutor profile.";
        }
    }

    if (form.coverType === "topic" && !form.topicId) {
        errors.topic = "Choose the topic this listing covers.";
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

    // Availability: dated time ranges
    if (form.times.length === 0) {
        errors.times = "Add at least one date and time.";
    }

    const timeErrors = form.times.map((slot) => {
        if (!slot.date || !slot.start || !slot.end) {
            return "Fill in the date, start time, and end time.";
        }
        if (slot.date < today) {
            return "Pick a date that hasn't passed.";
        }
        if (toMinutes(slot.end) <= toMinutes(slot.start)) {
            return "End time must be after the start time.";
        }
        if (sessionLength > 0 && toMinutes(slot.end) - toMinutes(slot.start) < sessionLength) {
            return `This range is shorter than one ${sessionLength}-minute session.`;
        }
        return "";
    });

    // Two ranges on the same date overlap when each starts before the other ends
    form.times.forEach((a, i) => {
        form.times.forEach((b, j) => {
            if (j <= i || timeErrors[i] || timeErrors[j] || a.date !== b.date) {
                return;
            }

            if (toMinutes(a.start) < toMinutes(b.end) && toMinutes(b.start) < toMinutes(a.end)) {
                timeErrors[j] = `Overlaps with time #${i + 1} on the same date.`;
            }
        });
    });

    if (timeErrors.some(Boolean)) {
        errors.timeSlots = timeErrors;
    }

    return errors;
}
