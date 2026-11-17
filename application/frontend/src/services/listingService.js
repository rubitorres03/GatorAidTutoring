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
//   course_id,          // null for a topic-only listing
//   session_length,     // minutes
//   session_modality,   // "Online" | "In Person" | "Both"
//   tag_ids,            // TUTOR_LISTING_TAG rows (includes the Subject Tag of a topic-only listing)
//   availability: [{ available_date, start_time, end_time }]  // AVAILABILITY rows
// }
// The server adds tutor_account_id (from the login) and approval_status = 'Pending'.
//
// Later, replace the mock below with:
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

    return {
        ...listing,
        tutor_listing_id: nextMockListingId++,
        tutor_account_id: mockTutor.account_id,
        approval_status: "Pending",
    };
}
