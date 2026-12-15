// Everything the Create Tutor Listing page needs from "the backend".
// The tutor's general availability, profile, form options and listings come
// from the backend API. Blocked dates and listing creation still need backend support.
// When the backend is ready, only the bodies of these functions need to
// change; the page stays the same.

// The support mentioned above is now implemented below.

import { getMyGeneralAvailability } from "./availabilityService";
import { getMyTutorProfile, getTutorProfileFormOptions } from "./profileService";

const sessionLengths = [30, 45, 60, 90, 120]; // minutes

// The logged-in tutor's profile details the form checks against, or null
// when the account has no Tutor Profile yet.
async function currentTutor() {
    const profile = await getMyTutorProfile();

    if (!profile) {
        return null;
    }

    return {
        account_id: profile.account_id,
        session_modality: profile.session_modality,   // TUTOR_PROFILE.session_modality
        approval_status: profile.approval_status,
        course_ids: profile.course_ids,               // TUTOR_PROFILE_COURSE rows
    };
}

// Options for the form's dropdowns and checkboxes, plus the tutor's general
// availability for "Import from my profile".
// Profile options come from GET /api/me/tutor-profile/options.
export async function getListingFormOptions() {
    const tutor = await currentTutor();

    if (tutor) {
        // If the availability can't be loaded the form still opens; the
        // import button then just has nothing to import.
        tutor.general_availability = await getMyGeneralAvailability().catch(() => null) || [];
    }

    if (!tutor) {
        return { tutor: null };
    }

    const options = await getTutorProfileFormOptions();
    const response = await fetch("/api/listings/blocked-dates", { credentials: "include" });
    if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.error || "Unable to load blocked dates.");
    }
    const blockedDates = await response.json();
    if (!Array.isArray(blockedDates)) {
        throw new Error("The server returned invalid blocked dates.");
    }

    return {
        tutor,
        courses: options.courses,
        subjectTopics: options.tags.filter((tag) => tag.category === "Subject"),
        tags: options.tags.filter((tag) => tag.category !== "Subject"),
        // Previous placeholder: blockedDates: [], // No blocked dates endpoint yet.
        blockedDates,
        sessionLengths,
        modalities: options.modalities,
    };
}

// Original contract and implementation notes (before independent schedules):
// Submits a new Tutor Listing. `listing` uses the database column names:
// {
//   title, description,
//   course_ids,         // [] for a topic-only listing; otherwise one or more courses
//   session_length,     // minutes
//   session_modality,   // "Online" | "In Person" | "Both"
//   tag_ids,            // TUTOR_LISTING_TAG rows (includes the Subject Tags of a topic-only listing)
//   availability: [{ start_date, start_time, end_time, recurrence, end_date }]  // AVAILABILITY rows
// }
// The server should add tutor_account_id (from the login) and approval_status = 'Pending'.
//
// Intended design, one listing per course: TUTOR_LISTING.course_id holds a single course,
// so when `course_ids` has several courses the server
// inserts one TUTOR_LISTING row per course, each with its own copy of the
// TUTOR_LISTING_TAG and AVAILABILITY rows, all in one transaction (all or
// nothing). A topic-only listing (course_ids = []) is one row with
// course_id = NULL. The final response contract still needs confirmation.
//
// Later, once POST /api/listings is fixed:
//   const response = await fetch("/api/listings", {
//       method: "POST",
//       credentials: "include",
//       headers: { "Content-Type": "application/json" },
//       body: JSON.stringify(listing),
//   });
//   if (!response.ok) throw new Error("Unable to submit listing");
//   return response.json();
// Current contract: services contains one course_id or topic_id and its own availability.
export async function createListing(listing) {
    // A topic-only listing is a single row with no course.
    // Do not report success until the backend can actually create listings.
    const response = await fetch("/api/listings", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(listing),
    });

    if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.error || result.message || "Unable to submit listing.");
    }

    const listings = await response.json();
    if (!Array.isArray(listings) || listings.length !== listing.services.length || listings.some((item) => !item || !Array.isArray(item.tag_ids) || !Array.isArray(item.availability))) {
        throw new Error("The server returned an invalid listing confirmation. Check My Listings before submitting again.");
    }
    return listings;
}

// The logged-in tutor's listings, newest first, for the tutor dashboard.
// Each has its course code. Removed listings are left out by the server.
// Schedule rows are not currently returned by the endpoint.
// The previous limitation above is resolved: each listing now includes its schedule rows.
export async function getMyListings() {
    const response = await fetch("/api/me/listings", {
        credentials: "include",
    });

    if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.error || result.message || "Unable to load your listings.");
    }

    const listings = await response.json();

    if (!Array.isArray(listings)) {
        throw new Error("The server returned an invalid listings response.");
    }

    return listings.map((listing) => {
        let course = null;

        if (listing.course_id !== null && listing.course_id !== undefined) {
            course = {
                course_id: listing.course_id,
                code: listing.course_code,
                name: listing.course_name,
            };
        }

        return { ...listing, course };
    });
}