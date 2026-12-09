// Everything the Create Tutor Listing page needs from "the backend".
// Right now these functions read and write the in-memory mock tables in
// data/mockDb.js. When the backend is ready, only the bodies of these
// functions need to change; the page stays the same.

import {
    AVAILABILITY,
    TAG,
    TUTOR_LISTING,
    TUTOR_LISTING_TAG,
    TUTOR_PROFILE_COURSE,
    allCoursesWithCodes,
    blockedDates,
    courseWithCode,
    findTutorProfile,
    nextId,
    tagOption,
} from "../data/mockDb";
import { sessionLengths, modalities } from "../data/mockListingFormOptions";
import { getCurrentAccountId } from "./currentAccount";
import { fakeNetworkDelay } from "./fakeNetwork";

// The logged-in tutor's profile details the form checks against, or null
// when the account has no Tutor Profile yet.
function currentTutor() {
    const accountId = getCurrentAccountId();
    const profile = findTutorProfile(accountId);
    restoreSavedGeneralAvailability(accountId);

    if (!profile) {
        return null;
    }

    return {
        account_id: accountId,
        session_modality: profile.session_modality,   // TUTOR_PROFILE.session_modality
        approval_status: profile.approval_status,
        course_ids: TUTOR_PROFILE_COURSE                // TUTOR_PROFILE_COURSE rows
            .filter((row) => row.tutor_account_id === accountId)
            .map((row) => row.course_id),
        // The tutor's general AVAILABILITY rows (tutor_listing_id = NULL)
        general_availability: AVAILABILITY
            .filter((row) => row.tutor_account_id === accountId && row.tutor_listing_id === null)
            .map((row) => ({ ...row })),
    };
}

// Options for the form's dropdowns and checkboxes.
// Later: return (await fetch("/api/listings/form-options")).json();
export async function getListingFormOptions() {
    return {
        tutor: currentTutor(),
        courses: allCoursesWithCodes(),
        subjectTopics: TAG.filter((tag) => tag.tag_category === "Subject").map(tagOption),
        tags: TAG.filter((tag) => tag.tag_category !== "Subject").map(tagOption),
        blockedDates: blockedDates(),
        sessionLengths,
        modalities,
    };
}

// Submits a new Tutor Listing. `listing` uses the M2 column names:
// {
//   title, description,
//   course_ids,         // [] for a topic-only listing; otherwise one or more courses
//   session_length,     // minutes
//   session_modality,   // "Online" | "In Person" | "Both"
//   tag_ids,            // TUTOR_LISTING_TAG rows (includes the Subject Tags of a topic-only listing)
//   availability: [{ start_date, start_time, end_time, recurrence, end_date }]  // AVAILABILITY rows
// }
// The server adds tutor_account_id (from the login) and approval_status = 'Pending'.
//
// One listing per course: TUTOR_LISTING.course_id holds a single course
// (M2 Â§2.2.3, Â§5.1.7), so when `course_ids` has several courses the server
// inserts one TUTOR_LISTING row per course, each with its own copy of the
// TUTOR_LISTING_TAG and AVAILABILITY rows, all in one transaction (all or
// nothing). A topic-only listing (course_ids = []) is one row with
// course_id = NULL. The response is always an array of the created listings.
//
// Later, once POST /api/listings exists:
//   const response = await fetch("/api/listings", {
//       method: "POST",
//       headers: { "Content-Type": "application/json" },
//       body: JSON.stringify(listing),
//   });
//   if (!response.ok) throw new Error("Unable to submit listing");
//   return response.json();
export async function createListing(listing) {
    await fakeNetworkDelay(600);

    const tutor = currentTutor();
    if (!tutor) {
        throw new Error("Create a tutor profile before submitting a listing.");
    }

    const { course_ids, tag_ids, availability, ...shared } = listing;

    // A topic-only listing is a single row with no course
    const courseIds = course_ids.length > 0 ? course_ids : [null];

    return courseIds.map((courseId) => {
        const row = {
            tutor_listing_id: nextId(TUTOR_LISTING, "tutor_listing_id"),
            tutor_account_id: tutor.account_id,
            title: shared.title,
            description: shared.description,
            course_id: courseId,
            session_length: shared.session_length,
            session_modality: shared.session_modality,
            approval_status: "Pending",
        };
        TUTOR_LISTING.push(row);

        tag_ids.forEach((tagId) => TUTOR_LISTING_TAG.push({ tutor_listing_id: row.tutor_listing_id, tag_id: tagId }));

        availability.forEach((slot) => {
            AVAILABILITY.push({
                availability_id: nextId(AVAILABILITY, "availability_id"),
                tutor_account_id: tutor.account_id,
                tutor_listing_id: row.tutor_listing_id,
                ...slot,
            });
        });

        return { ...row, tag_ids: [...tag_ids], availability: availability.map((slot) => ({ ...slot })) };
    });
}

// The logged-in tutor's listings, newest first, for the tutor dashboard.
// Each has its course code and its schedule rows. Removed listings are left out.
export async function getMyListings() {
    await fakeNetworkDelay();

    const accountId = getCurrentAccountId();

    return TUTOR_LISTING
        .filter((listing) => listing.tutor_account_id === accountId && listing.approval_status !== "Removed")
        .sort((a, b) => b.tutor_listing_id - a.tutor_listing_id)
        .map((listing) => ({
            ...listing,
            course: listing.course_id ? courseWithCode(listing.course_id) : null,
            availability: AVAILABILITY
                .filter((row) => row.tutor_listing_id === listing.tutor_listing_id)
                .map((row) => ({ ...row })),
        }));
}
// temp browser persistence for db
const availabilityStorageKey = (accountId) => `gatoraid:tutor-availability:${accountId}`;
const restoredAccounts = new Set();

function restoreSavedGeneralAvailability(accountId) {
    if (restoredAccounts.has(accountId)) return;
    restoredAccounts.add(accountId);

    try {
        const stored = window.localStorage.getItem(availabilityStorageKey(accountId));
        if (stored === null) return;
        const parsed = JSON.parse(stored);
        if (!Array.isArray(parsed)) return;
        for (let i = AVAILABILITY.length - 1; i >= 0; i -= 1) {
            if (AVAILABILITY[i].tutor_account_id === accountId && AVAILABILITY[i].tutor_listing_id === null) {
                AVAILABILITY.splice(i, 1);
            }
        }
        parsed.forEach((entry) => {
            AVAILABILITY.push({
                ...entry,
                tutor_account_id: accountId,
                tutor_listing_id: null,
            });
        });
    } catch {
        // tbd
    }
}

export async function getMyGeneralAvailability() {
    await fakeNetworkDelay(200);
    const tutor = currentTutor();
    if (!tutor) return null;
    return tutor.general_availability;
}

export async function saveMyGeneralAvailability(slots) {
    await fakeNetworkDelay(300);
    const tutor = currentTutor();
    if (!tutor) throw new Error("Create a tutor profile before managing availability.");
    if (tutor.approval_status !== "Approved") {
        throw new Error("Your tutor profile must be approved before managing availability.");
    }
    if (!Array.isArray(slots)) throw new Error("Invalid availability data.");

    const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) &&
        !Number.isNaN(new Date(`${s}T12:00:00`).getTime());
    const isTime = (s) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
    const validRecurrences = new Set(["Once", "Daily", "Weekly", "Biweekly"]);
    const cleaned = slots.map((slot) => ({
        start_date: String(slot.start_date || ""),
        start_time: String(slot.start_time || ""),
        end_time: String(slot.end_time || ""),
        recurrence: String(slot.recurrence || ""),
        end_date: slot.end_date || null,
    }));

    for (const slot of cleaned) {
        if (!isDate(slot.start_date) || !isTime(slot.start_time) || !isTime(slot.end_time) ||
            slot.start_time >= slot.end_time || !validRecurrences.has(slot.recurrence) ||
            (slot.end_date !== null && (!isDate(slot.end_date) || slot.end_date < slot.start_date))) {
            throw new Error("Check your availability dates and times before saving.");
        }
    }

    // prevent exact dupes. Overlapping different ranges remain permitted,
    // matching the current listing availability model
    const keys = cleaned.map((slot) => [slot.start_date, slot.start_time, slot.end_time, slot.recurrence, slot.end_date].join("|"));
    if (new Set(keys).size !== keys.length) throw new Error("Remove duplicate availability slots.");

    for (let i = AVAILABILITY.length - 1; i >= 0; i -= 1) {
        if (AVAILABILITY[i].tutor_account_id === tutor.account_id && AVAILABILITY[i].tutor_listing_id === null) {
            AVAILABILITY.splice(i, 1);
        }
    }
    const firstId = nextId(AVAILABILITY, "availability_id");
    const saved = cleaned.map((slot, index) => ({
        availability_id: firstId + index,
        tutor_account_id: tutor.account_id,
        tutor_listing_id: null,
        ...slot,
    }));
    AVAILABILITY.push(...saved);
    try {
        window.localStorage.setItem(availabilityStorageKey(tutor.account_id), JSON.stringify(saved));
    } catch {
        // continue w in-memory state if localStorage is unavailable
    }
    return saved.map((row) => ({ ...row }));
}
