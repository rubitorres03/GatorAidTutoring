// In-memory copy of application/backend/db/mockdata.sql.
//
// Table and column names match schema.sql so the mock services in
// src/services/ can be swapped for real API calls without changing pages.
// The arrays are plain module state: changes made by the services (accepting
// a request, creating a listing, ...) last until the page is reloaded.
//
// Format notes: dates are "YYYY-MM-DD", times are "HH:MM" (what <input
// type="time"> uses), DATETIME values are "YYYY-MM-DD HH:MM:SS".
// Passwords and picture bytes are left out.

export const ACCOUNT = [
    { account_id: 1, name: "Admin Team", sfsu_email: "admin@sfsu.edu", role: "Administrator", account_status: "Active", major: null, account_bio: null },
    { account_id: 2, name: "Maya Chen", sfsu_email: "mchen@sfsu.edu", role: "Student", account_status: "Active", major: "Computer Science", account_bio: "Senior CS student who loves debugging and team projects." },
    { account_id: 3, name: "Daniel Ortiz", sfsu_email: "dortiz@sfsu.edu", role: "Student", account_status: "Active", major: "Mathematics", account_bio: "Math major focused on calculus and statistics." },
    { account_id: 4, name: "Priya Patel", sfsu_email: "ppatel@sfsu.edu", role: "Student", account_status: "Active", major: "Economics", account_bio: "Economics junior; happy to explain supply and demand with real examples." },
    { account_id: 5, name: "Jordan Kim", sfsu_email: "jkim@sfsu.edu", role: "Student", account_status: "Active", major: "English", account_bio: "Writing center volunteer who enjoys helping with essays." },
    { account_id: 6, name: "Alex Rivera", sfsu_email: "arivera@sfsu.edu", role: "Student", account_status: "Active", major: "Physics", account_bio: "Physics major; new to tutoring." },
    { account_id: 7, name: "Sam Nguyen", sfsu_email: "snguyen@sfsu.edu", role: "Student", account_status: "Active", major: "Computer Science", account_bio: "Sophomore looking for help with data structures." },
    { account_id: 8, name: "Taylor Brooks", sfsu_email: "tbrooks@sfsu.edu", role: "Student", account_status: "Active", major: "Business", account_bio: null },
    { account_id: 9, name: "Chris Delgado", sfsu_email: "cdelgado@sfsu.edu", role: "Student", account_status: "Active", major: "Biology", account_bio: "Pre-med student working through calculus." },
    { account_id: 10, name: "Morgan Lee", sfsu_email: "mlee@sfsu.edu", role: "Student", account_status: "Active", major: "Computer Science", account_bio: null },
    { account_id: 11, name: "Riley Johnson", sfsu_email: "rjohnson@sfsu.edu", role: "Student", account_status: "Active", major: null, account_bio: null },
    { account_id: 12, name: "Spam Account", sfsu_email: "spam@sfsu.edu", role: "Student", account_status: "Removed", major: null, account_bio: null },
    { account_id: 13, name: "Nora Haddad", sfsu_email: "nhaddad@sfsu.edu", role: "Student", account_status: "Active", major: "Physics", account_bio: "Physics senior who has been a lab assistant for two semesters." },
    { account_id: 14, name: "Ethan Park", sfsu_email: "epark@sfsu.edu", role: "Student", account_status: "Active", major: "English", account_bio: "English major who loves helping people turn rough drafts into clear arguments." },
].map((account) => ({
    ...account,
    // Profile pictures are uploaded through the app, so none are seeded.
    // In the browser they are kept as data URLs.
    profile_picture: null,
    profile_picture_type: null,
    profile_picture_thumbnail: null,
}));

export const TUTOR_PROFILE = [
    { account_id: 2, tutor_profile_bio: "I tutor intro programming through software engineering. I focus on understanding the why, not just getting code to run.", session_modality: "Both", approval_status: "Approved", reviewed_by_account_id: 1, reviewed_date: "2026-10-01 10:00:00", rejection_reason: null },
    { account_id: 3, tutor_profile_bio: "Calculus and statistics tutor with two years of experience. Lots of practice problems and step-by-step explanations.", session_modality: "In Person", approval_status: "Approved", reviewed_by_account_id: 1, reviewed_date: "2026-10-02 11:30:00", rejection_reason: null },
    { account_id: 4, tutor_profile_bio: "Micro and macro economics tutor. I connect graphs to real-world news so concepts stick.", session_modality: "Online", approval_status: "Approved", reviewed_by_account_id: 1, reviewed_date: "2026-10-03 09:15:00", rejection_reason: null },
    { account_id: 5, tutor_profile_bio: "Writing tutor for essays, research papers, and personal statements at any stage of the draft.", session_modality: "Both", approval_status: "Approved", reviewed_by_account_id: 1, reviewed_date: "2026-10-05 14:00:00", rejection_reason: null },
    { account_id: 6, tutor_profile_bio: "Physics tutor for mechanics and introductory calculus-based physics.", session_modality: "In Person", approval_status: "Pending", reviewed_by_account_id: null, reviewed_date: null, rejection_reason: null },
    { account_id: 13, tutor_profile_bio: "Physics tutor for mechanics and electricity and magnetism, with lots of worked examples.", session_modality: "Both", approval_status: "Approved", reviewed_by_account_id: 1, reviewed_date: "2026-10-11 10:00:00", rejection_reason: null },
    { account_id: 14, tutor_profile_bio: "Writing tutor for ENG composition courses, from thesis statements to citations.", session_modality: "Online", approval_status: "Approved", reviewed_by_account_id: 1, reviewed_date: "2026-10-11 10:30:00", rejection_reason: null },
];

export const DEPARTMENT = [
    { department_id: 1, department_abbreviation: "CSC", department_name: "Computer Science" },
    { department_id: 2, department_abbreviation: "MATH", department_name: "Mathematics" },
    { department_id: 3, department_abbreviation: "ECON", department_name: "Economics" },
    { department_id: 4, department_abbreviation: "PHYS", department_name: "Physics" },
    { department_id: 5, department_abbreviation: "ENG", department_name: "English" },
];

export const COURSE = [
    { course_id: 1, department_id: 1, course_number: "210", course_name: "Introduction to Computer Programming" },
    { course_id: 2, department_id: 1, course_number: "220", course_name: "Data Structures" },
    { course_id: 3, department_id: 1, course_number: "340", course_name: "Programming Methodology" },
    { course_id: 4, department_id: 1, course_number: "413", course_name: "Software Development" },
    { course_id: 5, department_id: 1, course_number: "648", course_name: "Software Engineering" },
    { course_id: 6, department_id: 2, course_number: "226", course_name: "Calculus I" },
    { course_id: 7, department_id: 2, course_number: "227", course_name: "Calculus II" },
    { course_id: 8, department_id: 2, course_number: "324", course_name: "Probability and Statistics" },
    { course_id: 9, department_id: 3, course_number: "101", course_name: "Introduction to Microeconomics" },
    { course_id: 10, department_id: 3, course_number: "102", course_name: "Introduction to Macroeconomics" },
    { course_id: 11, department_id: 4, course_number: "220", course_name: "General Physics with Calculus I" },
    { course_id: 12, department_id: 5, course_number: "214", course_name: "Second-Year Written Composition" },
    { course_id: 13, department_id: 4, course_number: "230", course_name: "General Physics with Calculus II" },
    { course_id: 14, department_id: 5, course_number: "114", course_name: "First-Year Written Composition" },
];

export const TAG = [
    { tag_id: 1, tag_name: "Exam Prep", tag_category: "Academic Preference" },
    { tag_id: 2, tag_name: "Homework Help", tag_category: "Academic Preference" },
    { tag_id: 3, tag_name: "Project Guidance", tag_category: "Academic Preference" },
    { tag_id: 4, tag_name: "Patient", tag_category: "Tutoring Preference" },
    { tag_id: 5, tag_name: "Step-by-Step", tag_category: "Tutoring Preference" },
    { tag_id: 6, tag_name: "Visual Learner", tag_category: "Tutoring Preference" },
    { tag_id: 7, tag_name: "Java", tag_category: "Expertise" },
    { tag_id: 8, tag_name: "Python", tag_category: "Expertise" },
    { tag_id: 9, tag_name: "JavaScript", tag_category: "Expertise" },
    { tag_id: 10, tag_name: "Calculus", tag_category: "Expertise" },
    { tag_id: 11, tag_name: "Statistics", tag_category: "Expertise" },
    { tag_id: 12, tag_name: "Extended Time Friendly", tag_category: "Accommodation" },
    { tag_id: 13, tag_name: "Captioned Sessions", tag_category: "Accommodation" },
    { tag_id: 14, tag_name: "Writing", tag_category: "Subject" },
    { tag_id: 15, tag_name: "Study Skills", tag_category: "Subject" },
    { tag_id: 16, tag_name: "Interview Prep", tag_category: "Subject" },
];

// What students want help with
export const ACCOUNT_COURSE = [
    [7, 2], [7, 3],
    [8, 9], [8, 6],
    [9, 6], [9, 7],
    [10, 5], [10, 4],
    [11, 12],
].map(([account_id, course_id]) => ({ account_id, course_id }));

export const ACCOUNT_TAG = [
    [7, 2], [7, 4], [7, 7],
    [8, 1], [8, 6],
    [9, 1], [9, 5], [9, 12],
    [10, 3], [10, 16],
    [11, 14], [11, 15],
].map(([account_id, tag_id]) => ({ account_id, tag_id }));

export const TUTOR_PROFILE_COURSE = [
    [2, 1], [2, 2], [2, 3], [2, 4], [2, 5],
    [3, 6], [3, 7], [3, 8],
    [4, 9], [4, 10],
    [6, 11],
    [13, 11], [13, 13],
    [14, 12], [14, 14],
].map(([tutor_account_id, course_id]) => ({ tutor_account_id, course_id }));

export const TUTOR_PROFILE_TAG = [
    [2, 3], [2, 7], [2, 8], [2, 9], [2, 16],
    [3, 1], [3, 5], [3, 10], [3, 11], [3, 12],
    [4, 1], [4, 6], [4, 13],
    [5, 4], [5, 14], [5, 15],
    [6, 5],
    [13, 5], [13, 10],
    [14, 4], [14, 14],
].map(([tutor_account_id, tag_id]) => ({ tutor_account_id, tag_id }));

export const TUTOR_LISTING = [
    [1, 2, "CSC 648 Team Project Help", "Help with sprint planning, Git workflow, and getting your team app deployed.", 5, 60, "Both", "Approved"],
    [2, 2, "Data Structures Exam Prep", "Linked lists, trees, hash tables, and Big-O practice before your midterm or final.", 2, 60, "Online", "Approved"],
    [3, 2, "Intro to Programming in Java", "Variables, loops, methods, and your first classes, explained slowly with examples.", 1, 45, "In Person", "Approved"],
    [4, 2, "Technical Interview Practice", "Mock coding interviews with feedback on problem solving and communication.", null, 60, "Online", "Approved"],
    [5, 3, "Calculus I: Limits to Integrals", "Limits, derivatives, and an introduction to integrals with lots of practice problems.", 6, 60, "In Person", "Approved"],
    [6, 3, "Calculus II Series and Sequences", "Convergence tests, power series, and Taylor series broken down step by step.", 7, 60, "In Person", "Approved"],
    [7, 3, "Stats Homework Help", "Probability, distributions, and hypothesis testing for MATH 324 homework.", 8, 45, "In Person", "Approved"],
    [8, 4, "Microeconomics Made Simple", "Supply and demand, elasticity, and market structures using real-world examples.", 9, 60, "Online", "Approved"],
    [9, 4, "Macroeconomics Midterm Review", "GDP, inflation, and monetary policy review sessions before the ECON 102 midterm.", 10, 90, "Online", "Approved"],
    [10, 5, "Essay Writing Help", "Brainstorming, outlining, and revising essays for any class.", null, 60, "Both", "Approved"],
    [11, 5, "ENG 214 Research Paper Support", "Help finding sources, building an argument, and citing correctly.", 12, 60, "Online", "Pending"],
    [12, 4, "Guaranteed A in Econ", "I will do your econ homework for you.", 9, 30, "Online", "Rejected"],
    [13, 4, "ECON 102 Weekly Office Hours", "Drop-in style help with macroeconomics problem sets.", 10, 60, "Online", "Removed"],
    [14, 13, "Mechanics Problem Sessions", "Forces, energy, and momentum problems worked through step by step for PHYS 220.", 11, 60, "In Person", "Approved"],
    [15, 13, "Physics II: Electricity and Magnetism", "Electric fields, circuits, and magnetism practice for PHYS 230 exams.", 13, 60, "Online", "Approved"],
    [16, 14, "ENG 214 Argument and Citation Help", "Build a clear argument, use sources well, and cite them correctly.", 12, 60, "Both", "Approved"],
    [17, 14, "First-Year Writing Basics", "Thesis statements, paragraph structure, and revising for ENG 114.", 14, 45, "Online", "Approved"],
].map(([tutor_listing_id, tutor_account_id, title, description, course_id, session_length, session_modality, approval_status]) => ({
    tutor_listing_id, tutor_account_id, title, description, course_id, session_length, session_modality, approval_status,
}));

export const TUTOR_LISTING_TAG = [
    [1, 3], [1, 9],
    [2, 1], [2, 7],
    [3, 4], [3, 5], [3, 7],
    [4, 16], [4, 8],
    [5, 5], [5, 10],
    [6, 1], [6, 10],
    [7, 2], [7, 11],
    [8, 6],
    [9, 1],
    [10, 14], [10, 4],
    [11, 14],
    [13, 1],
    [14, 5],
    [15, 10],
    [16, 14],
    [17, 14], [17, 4],
].map(([tutor_listing_id, tag_id]) => ({ tutor_listing_id, tag_id }));

// tutor_listing_id null = the tutor's general availability.
// Weekly/Biweekly rows repeat on start_date's weekday.
export const AVAILABILITY = [
    [1, 2, null, "2026-08-24", "14:00", "17:00", "Weekly", "2026-12-18"],
    [2, 2, null, "2026-08-26", "14:00", "17:00", "Weekly", "2026-12-18"],
    [3, 3, null, "2026-08-25", "10:00", "13:00", "Weekly", "2026-12-18"],
    [4, 3, null, "2026-08-27", "10:00", "13:00", "Weekly", "2026-12-18"],
    [5, 4, null, "2026-08-28", "09:00", "12:00", "Weekly", null],
    [6, 5, null, "2026-08-29", "11:00", "15:00", "Biweekly", null],
    [7, 2, 1, "2026-11-18", "18:00", "20:00", "Weekly", "2026-12-16"],
    [8, 2, 2, "2026-11-20", "16:00", "18:00", "Once", null],
    [9, 2, 3, "2026-11-21", "12:00", "14:00", "Once", null],
    [10, 2, 4, "2026-11-22", "10:00", "12:00", "Once", null],
    [11, 3, 5, "2026-11-19", "15:00", "17:00", "Weekly", "2026-12-17"],
    [12, 3, 6, "2026-11-24", "15:00", "17:00", "Weekly", "2026-12-15"],
    [13, 3, 7, "2026-11-20", "13:00", "15:00", "Once", null],
    [14, 4, 8, "2026-11-17", "18:00", "20:00", "Biweekly", "2026-12-15"],
    [15, 4, 9, "2026-12-01", "17:00", "20:00", "Once", null],
    [16, 5, 10, "2026-11-23", "13:00", "16:00", "Daily", "2026-11-28"],
    [17, 5, 11, "2026-11-30", "13:00", "15:00", "Once", null],
    [18, 4, 13, "2026-11-13", "16:00", "18:00", "Weekly", null],
    [19, 13, null, "2026-08-25", "13:00", "16:00", "Weekly", "2026-12-18"],
    [20, 13, 14, "2026-11-18", "13:00", "15:00", "Weekly", "2026-12-16"],
    [21, 13, 15, "2026-11-20", "10:00", "12:00", "Weekly", "2026-12-18"],
    [22, 14, null, "2026-08-27", "15:00", "18:00", "Weekly", "2026-12-18"],
    [23, 14, 16, "2026-11-19", "16:00", "18:00", "Weekly", "2026-12-17"],
    [24, 14, 17, "2026-11-21", "11:00", "12:00", "Biweekly", null],
].map(([availability_id, tutor_account_id, tutor_listing_id, start_date, start_time, end_time, recurrence, end_date]) => ({
    availability_id, tutor_account_id, tutor_listing_id, start_date, start_time, end_time, recurrence, end_date,
}));

export const BLOCKED_DATE = [
    { blocked_date: "2026-11-11", reason: "Veterans Day" },
    { blocked_date: "2026-11-26", reason: "Thanksgiving Break" },
    { blocked_date: "2026-11-27", reason: "Thanksgiving Break" },
];

export const APPOINTMENT = [
    [1, 7, 2, 2, "2026-10-20", "16:00", 60, "Completed"],
    [2, 10, 2, 1, "2026-10-21", "18:00", 60, "Completed"],
    [3, 9, 3, 5, "2026-10-22", "15:00", 60, "Completed"],
    [4, 8, 4, 8, "2026-10-23", "18:00", 60, "Completed"],
    [5, 11, 5, 10, "2026-10-25", "13:00", 60, "Completed"],
    [6, 7, 2, null, "2026-11-16", "14:00", 60, "Confirmed"],
    [7, 9, 3, 6, "2026-11-24", "15:00", 60, "Confirmed"],
    [8, 8, 4, 9, "2026-12-01", "17:00", 90, "Requested"],
    [9, 10, 2, 4, "2026-11-22", "10:00", 60, "Requested"],
    [10, 11, 5, 10, "2026-11-23", "13:00", 60, "Cancelled"],
    [11, 3, 2, 3, "2026-11-21", "12:00", 45, "Confirmed"],
].map(([appointment_id, student_account_id, tutor_account_id, tutor_listing_id, appointment_date, appointment_time, session_length, appointment_status]) => ({
    appointment_id, student_account_id, tutor_account_id, tutor_listing_id, appointment_date, appointment_time, session_length, appointment_status,
}));

export const REVIEW = [
    { review_id: 1, appointment_id: 1, review_rating: 5, review_text: "Maya explained hash tables better than my lecture did. Passed my midterm!", approval_status: "Approved" },
    { review_id: 2, appointment_id: 2, review_rating: 4, review_text: "Really helpful with our Git workflow. Session went a little over time.", approval_status: "Approved" },
    { review_id: 3, appointment_id: 3, review_rating: 5, review_text: "Daniel is patient and the practice problems were exactly what I needed.", approval_status: "Approved" },
    { review_id: 4, appointment_id: 4, review_rating: 3, review_text: "Good explanations, but the session felt rushed.", approval_status: "Pending" },
    { review_id: 5, appointment_id: 5, review_rating: 1, review_text: "Worst tutor ever, total waste of time!!! (contains personal attacks)", approval_status: "Rejected" },
];

// ---------------------------------------------------------------------
// Small lookup helpers shared by the mock services
// ---------------------------------------------------------------------

// Next id for a table, like AUTO_INCREMENT
export function nextId(table, idField) {
    return table.reduce((max, row) => Math.max(max, row[idField]), 0) + 1;
}

export function findAccount(accountId) {
    return ACCOUNT.find((account) => account.account_id === accountId) || null;
}

export function findTutorProfile(accountId) {
    return TUTOR_PROFILE.find((profile) => profile.account_id === accountId) || null;
}

// COURSE joined with DEPARTMENT: { course_id, code: "CSC 220", name }
export function courseWithCode(courseId) {
    const course = COURSE.find((item) => item.course_id === courseId);

    if (!course) {
        return null;
    }

    const department = DEPARTMENT.find((item) => item.department_id === course.department_id);
    return {
        course_id: course.course_id,
        code: `${department.department_abbreviation} ${course.course_number}`,
        name: course.course_name,
    };
}

export function allCoursesWithCodes() {
    return COURSE.map((course) => courseWithCode(course.course_id));
}

// TAG rows in the shape the forms use: { tag_id, name, category }
export function tagOption(tag) {
    return { tag_id: tag.tag_id, name: tag.tag_name, category: tag.tag_category };
}

export function blockedDates() {
    return BLOCKED_DATE.map((row) => ({ ...row }));
}
