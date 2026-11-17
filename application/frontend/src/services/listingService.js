// Everything the Create Tutor Listing page needs from "the backend".
// Right now both functions use mock data. When the backend is ready,
// only the bodies of these two functions need to change; the page stays the same.

import {
    mockTutor,
    mockCourses,
    mockSubjectTopics,
    mockTags,
    sessionLengths,
    modalities,
} from "../data/mockListingFormOptions";

// Waits a little so the "Submitting..." state is visible like a real request
function fakeNetworkDelay(ms = 600) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

// Options for the form's dropdowns and checkboxes.
// Later: return (await fetch("/api/listings/form-options")).json();
export async function getListingFormOptions() {
    return {
        tutor: mockTutor,
        courses: mockCourses,
        subjectTopics: mockSubjectTopics,
        tags: mockTags,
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
//   availability: [{ available_date, start_time, end_time }]  // AVAILABILITY rows
// }
// The server adds tutor_account_id (from the login) and approval_status = 'Pending'.
//
// One listing per course: TUTOR_LISTING.course_id holds a single course
// (M2 §2.2.3, §5.1.7), so when `course_ids` has several courses the server
// inserts one TUTOR_LISTING row per course, each with its own copy of the
// TUTOR_LISTING_TAG and AVAILABILITY rows, all in one transaction (all or
// nothing). A topic-only listing (course_ids = []) is one row with
// course_id = NULL. The response is always an array of the created listings.
//
// Why the fetch below is commented out: the backend only has
// GET /api/listings (search) so far. There is no POST route or controller to
// save a listing yet, and no login to supply tutor_account_id, so calling
// fetch now would just fail with a 404. Until then, the mock underneath
// pretends to be the server so this page and its validation can be built and
// tested. Once POST /api/listings exists, delete the mock and uncomment this;
// the page itself won't need to change.
//
//   const response = await fetch("/api/listings", {
//       method: "POST",
//       headers: { "Content-Type": "application/json" },
//       body: JSON.stringify(listing),
//   });
//   if (!response.ok) throw new Error("Unable to submit listing");
//   return response.json();
let nextMockListingId = 100;

export async function createListing(listing) {
    await fakeNetworkDelay();

    const { course_ids, ...shared } = listing;

    // A topic-only listing is a single row with no course
    const courseIds = course_ids.length > 0 ? course_ids : [null];

    return courseIds.map((courseId) => ({
        ...shared,
        course_id: courseId,
        tutor_listing_id: nextMockListingId++,
        tutor_account_id: mockTutor.account_id,
        approval_status: "Pending",
    }));
}
