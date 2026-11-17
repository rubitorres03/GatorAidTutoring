// Mock data for the Create Tutor Listing form.
// The ids match application/backend/db/mockdata.sql, so the same ids will
// work once listingService.js loads these lists from the backend instead.

// The tutor who is "logged in" (no login yet). Account 2 in mockdata.sql.
// M2 §2.2.3: a listing's Course should be one on the tutor's Tutor Profile,
// and its Session Modality should fit the profile's.
export const mockTutor = {
    account_id: 2,
    session_modality: "Both",           // TUTOR_PROFILE.session_modality
    course_ids: [1, 2, 3, 4, 5],        // TUTOR_PROFILE_COURSE rows
    // The tutor's general AVAILABILITY rows (tutor_listing_id = NULL),
    // same as availability_id 1 and 2 in mockdata.sql. Each row has
    // exactly one of available_day (recurring) or available_date.
    general_availability: [
        { available_day: "Monday", available_date: null, start_time: "14:00", end_time: "17:00" },
        { available_day: "Wednesday", available_date: null, start_time: "14:00", end_time: "17:00" },
    ],
};

// COURSE joined with DEPARTMENT
export const mockCourses = [
    { course_id: 1, code: "CSC 210", name: "Introduction to Computer Programming" },
    { course_id: 2, code: "CSC 220", name: "Data Structures" },
    { course_id: 3, code: "CSC 340", name: "Programming Methodology" },
    { course_id: 4, code: "CSC 413", name: "Software Development" },
    { course_id: 5, code: "CSC 648", name: "Software Engineering" },
    { course_id: 6, code: "MATH 226", name: "Calculus I" },
    { course_id: 7, code: "MATH 227", name: "Calculus II" },
    { course_id: 8, code: "MATH 324", name: "Probability and Statistics" },
];

// TAG rows with tag_category = 'Subject' (topics that are not SFSU Courses)
export const mockSubjectTopics = [
    { tag_id: 16, name: "Interview Prep" },
    { tag_id: 15, name: "Study Skills" },
    { tag_id: 14, name: "Writing" },
];

// Other TAG rows a tutor can attach to a listing (optional)
export const mockTags = [
    { tag_id: 1, name: "Exam Prep", category: "Academic Preference" },
    { tag_id: 2, name: "Homework Help", category: "Academic Preference" },
    { tag_id: 3, name: "Project Guidance", category: "Academic Preference" },
    { tag_id: 4, name: "Patient", category: "Tutoring Preference" },
    { tag_id: 5, name: "Step-by-Step", category: "Tutoring Preference" },
    { tag_id: 6, name: "Visual Learner", category: "Tutoring Preference" },
    { tag_id: 7, name: "Java", category: "Expertise" },
    { tag_id: 8, name: "Python", category: "Expertise" },
    { tag_id: 9, name: "JavaScript", category: "Expertise" },
    { tag_id: 12, name: "Extended Time Friendly", category: "Accommodation" },
    { tag_id: 13, name: "Captioned Sessions", category: "Accommodation" },
];

export const sessionLengths = [30, 45, 60, 90, 120]; // minutes

export const modalities = ["Online", "In Person", "Both"];
