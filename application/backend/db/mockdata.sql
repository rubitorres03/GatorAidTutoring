-- =====================================================================
-- team_app mock data for the API tests
-- Loads only into the test database, team_app_test, never team_app: it
-- empties every table first, then reinserts, so it is safe to rerun there.
-- Create team_app_test with db/schema.sql before the first load.
-- All mock accounts share the password: Password123!  (bcrypt hash below)
-- =====================================================================

USE team_app_test;

SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE MESSAGE;
TRUNCATE TABLE REVIEW;
TRUNCATE TABLE APPOINTMENT;
TRUNCATE TABLE TUTOR_LISTING_TAG;
TRUNCATE TABLE TUTOR_PROFILE_TAG;
TRUNCATE TABLE TUTOR_PROFILE_COURSE;
TRUNCATE TABLE ACCOUNT_TAG;
TRUNCATE TABLE ACCOUNT_COURSE;
TRUNCATE TABLE AVAILABILITY;
TRUNCATE TABLE TUTOR_LISTING;
TRUNCATE TABLE TAG;
TRUNCATE TABLE COURSE;
TRUNCATE TABLE DEPARTMENT;
TRUNCATE TABLE TUTOR_PROFILE;
TRUNCATE TABLE ACCOUNT;
TRUNCATE TABLE BLOCKED_DATE;
SET FOREIGN_KEY_CHECKS = 1;

SET @pw = '$2b$10$K.ZyTtSSfcRqktGcZe/qReEzxY6sDYVxP7tDFJ500IcdNnS1N1tcW';

-- ---------------------------------------------------------------------
-- ACCOUNT  (1 = administrator; 2–6, 13–14 = tutors; 7–11 = students only;
--           12 = Removed account, cannot log in and is hidden)
-- Profile pictures are left empty: they are uploaded through the app.
-- ---------------------------------------------------------------------
INSERT INTO ACCOUNT (account_id, name, sfsu_email, password_hash, role, account_status, profile_picture, profile_picture_type, profile_picture_thumbnail, major, account_bio) VALUES
(1,  'Admin Team',      'admin@sfsu.edu',     @pw, 'Administrator', 'Active', NULL, NULL, NULL, NULL, NULL),
(2,  'Maya Chen',       'mchen@sfsu.edu',     @pw, 'Student', 'Active', NULL, NULL, NULL, 'Computer Science', 'Senior CS student who loves debugging and team projects.'),
(3,  'Daniel Ortiz',    'dortiz@sfsu.edu',    @pw, 'Student', 'Active', NULL, NULL, NULL, 'Mathematics', 'Math major focused on calculus and statistics.'),
(4,  'Priya Patel',     'ppatel@sfsu.edu',    @pw, 'Student', 'Active', NULL, NULL, NULL, 'Economics', 'Economics junior; happy to explain supply and demand with real examples.'),
(5,  'Jordan Kim',      'jkim@sfsu.edu',      @pw, 'Student', 'Active', NULL, NULL, NULL, 'English', 'Writing center volunteer who enjoys helping with essays.'),
(6,  'Alex Rivera',     'arivera@sfsu.edu',   @pw, 'Student', 'Active', NULL, NULL, NULL, 'Physics', 'Physics major; new to tutoring.'),
(7,  'Sam Nguyen',      'snguyen@sfsu.edu',   @pw, 'Student', 'Active', NULL, NULL, NULL, 'Computer Science', 'Sophomore looking for help with data structures.'),
(8,  'Taylor Brooks',   'tbrooks@sfsu.edu',   @pw, 'Student', 'Active', NULL, NULL, NULL, 'Business', NULL),
(9,  'Chris Delgado',   'cdelgado@sfsu.edu',  @pw, 'Student', 'Active', NULL, NULL, NULL, 'Biology', 'Pre-med student working through calculus.'),
(10, 'Morgan Lee',      'mlee@sfsu.edu',      @pw, 'Student', 'Active', NULL, NULL, NULL, 'Computer Science', NULL),
(11, 'Riley Johnson',   'rjohnson@sfsu.edu',  @pw, 'Student', 'Active', NULL, NULL, NULL, NULL, NULL),
(12, 'Spam Account',    'spam@sfsu.edu',      @pw, 'Student', 'Removed', NULL, NULL, NULL, NULL, NULL),
(13, 'Nora Haddad',     'nhaddad@sfsu.edu',   @pw, 'Student', 'Active', NULL, NULL, NULL, 'Physics', 'Physics senior who has been a lab assistant for two semesters.'),
(14, 'Ethan Park',      'epark@sfsu.edu',     @pw, 'Student', 'Active', NULL, NULL, NULL, 'English', 'English major who loves helping people turn rough drafts into clear arguments.');

-- ---------------------------------------------------------------------
-- TUTOR_PROFILE  (6 is Pending, so not public)
-- ---------------------------------------------------------------------
INSERT INTO TUTOR_PROFILE (account_id, tutor_profile_bio, session_modality, approval_status, reviewed_by_account_id, reviewed_date, rejection_reason) VALUES
(2, 'I tutor intro programming through software engineering. I focus on understanding the why, not just getting code to run.', 'Both',      'Approved', 1, '2026-10-01 10:00:00', NULL),
(3, 'Calculus and statistics tutor with two years of experience. Lots of practice problems and step-by-step explanations.',      'In Person', 'Approved', 1, '2026-10-02 11:30:00', NULL),
(4, 'Micro and macro economics tutor. I connect graphs to real-world news so concepts stick.',                                   'Online',    'Approved', 1, '2026-10-03 09:15:00', NULL),
(5, 'Writing tutor for essays, research papers, and personal statements at any stage of the draft.',                            'Both',      'Approved', 1, '2026-10-05 14:00:00', NULL),
(6, 'Physics tutor for mechanics and introductory calculus-based physics.',                                                       'In Person', 'Pending',  NULL, NULL, NULL),
(13, 'Physics tutor for mechanics and electricity and magnetism, with lots of worked examples.', 'Both',   'Approved', 1, '2026-10-11 10:00:00', NULL),
(14, 'Writing tutor for ENG composition courses, from thesis statements to citations.',          'Online', 'Approved', 1, '2026-10-11 10:30:00', NULL);

-- ---------------------------------------------------------------------
-- DEPARTMENT and COURSE
-- ---------------------------------------------------------------------
INSERT INTO DEPARTMENT (department_id, department_abbreviation, department_name) VALUES
(1, 'CSC',  'Computer Science'),
(2, 'MATH', 'Mathematics'),
(3, 'ECON', 'Economics'),
(4, 'PHYS', 'Physics'),
(5, 'ENG',  'English');

INSERT INTO COURSE (course_id, department_id, course_number, course_name) VALUES
(1,  1, '210', 'Introduction to Computer Programming'),
(2,  1, '220', 'Data Structures'),
(3,  1, '340', 'Programming Methodology'),
(4,  1, '413', 'Software Development'),
(5,  1, '648', 'Software Engineering'),
(6,  2, '226', 'Calculus I'),
(7,  2, '227', 'Calculus II'),
(8,  2, '324', 'Probability and Statistics'),
(9,  3, '101', 'Introduction to Microeconomics'),
(10, 3, '102', 'Introduction to Macroeconomics'),
(11, 4, '220', 'General Physics with Calculus I'),
(12, 5, '214', 'Second-Year Written Composition'),
(13, 4, '230', 'General Physics with Calculus II'),
(14, 5, '114', 'First-Year Written Composition');

-- ---------------------------------------------------------------------
-- TAG
-- ---------------------------------------------------------------------
INSERT INTO TAG (tag_id, tag_name, tag_category) VALUES
(1,  'Exam Prep',             'Academic Preference'),
(2,  'Homework Help',         'Academic Preference'),
(3,  'Project Guidance',      'Academic Preference'),
(4,  'Patient',               'Tutoring Preference'),
(5,  'Step-by-Step',          'Tutoring Preference'),
(6,  'Visual Learner',        'Tutoring Preference'),
(7,  'Java',                  'Expertise'),
(8,  'Python',                'Expertise'),
(9,  'JavaScript',            'Expertise'),
(10, 'Calculus',              'Expertise'),
(11, 'Statistics',            'Expertise'),
(12, 'Extended Time Friendly','Accommodation'),
(13, 'Captioned Sessions',    'Accommodation'),
(14, 'Writing',               'Subject'),
(15, 'Study Skills',          'Subject'),
(16, 'Interview Prep',        'Subject');

-- ---------------------------------------------------------------------
-- ACCOUNT_COURSE / ACCOUNT_TAG  (what students want help with)
-- ---------------------------------------------------------------------
INSERT INTO ACCOUNT_COURSE (account_id, course_id) VALUES
(7, 2), (7, 3),
(8, 9), (8, 6),
(9, 6), (9, 7),
(10, 5), (10, 4),
(11, 12);

INSERT INTO ACCOUNT_TAG (account_id, tag_id) VALUES
(7, 2), (7, 4), (7, 7),
(8, 1), (8, 6),
(9, 1), (9, 5), (9, 12),
(10, 3), (10, 16),
(11, 14), (11, 15);

-- ---------------------------------------------------------------------
-- TUTOR_PROFILE_COURSE / TUTOR_PROFILE_TAG
-- (every profile has ≥1 Tag and ≥1 Course or Subject Tag)
-- ---------------------------------------------------------------------
INSERT INTO TUTOR_PROFILE_COURSE (tutor_account_id, course_id) VALUES
(2, 1), (2, 2), (2, 5),
(3, 6), (3, 7),
(4, 9),
(6, 11),
(13, 11),
(14, 14);

INSERT INTO TUTOR_PROFILE_TAG (tutor_account_id, tag_id) VALUES
(2, 3), (2, 7), (2, 16),
(3, 1), (3, 10),
(4, 6),
(5, 4), (5, 14),
(6, 5),
(13, 5),
(14, 14);

-- ---------------------------------------------------------------------
-- TUTOR_LISTING
-- 1-7 Approved, one per public tutor plus a second for account 2, with
-- one listing in every department and two topic-only listings (2, 5).
-- 8 Pending; 9 Rejected; 10 removed by its own tutor.
-- ---------------------------------------------------------------------
INSERT INTO TUTOR_LISTING (tutor_listing_id, tutor_account_id, title, description, course_id, session_length, session_modality, approval_status, reviewed_by_account_id, reviewed_date, rejection_reason) VALUES
(1,  2,  'CSC 648 Team Project Help',       'Help with sprint planning, Git workflow, and getting your team app deployed.',            5,    60, 'Both',      'Approved', 1, '2026-10-06 10:00:00', NULL),
(2,  2,  'Technical Interview Practice',    'Mock coding interviews with feedback on problem solving and communication.',            NULL, 60, 'Online',    'Approved', 1, '2026-10-06 10:15:00', NULL),
(3,  3,  'Calculus I: Limits to Integrals', 'Limits, derivatives, and an introduction to integrals with lots of practice problems.',  6,    60, 'In Person', 'Approved', 1, '2026-10-07 13:00:00', NULL),
(4,  4,  'Microeconomics Made Simple',      'Supply and demand, elasticity, and market structures using real-world examples.',        9,    60, 'Online',    'Approved', 1, '2026-10-08 09:00:00', NULL),
(5,  5,  'Essay Writing Help',              'Brainstorming, outlining, and revising essays for any class.',                         NULL, 60, 'Both',      'Approved', 1, '2026-10-09 15:00:00', NULL),
(6,  13, 'Mechanics Problem Sessions',      'Forces, energy, and momentum problems worked through step by step for PHYS 220.',      11,   60, 'In Person', 'Approved', 1, '2026-10-12 09:00:00', NULL),
(7,  14, 'First-Year Writing Basics',       'Thesis statements, paragraph structure, and revising for ENG 114.',                    14,   45, 'Online',    'Approved', 1, '2026-10-12 09:15:00', NULL),
(8,  5,  'ENG 214 Research Paper Support',  'Help finding sources, building an argument, and citing correctly.',                     12,   60, 'Online',    'Pending',  NULL, NULL, NULL),
(9,  4,  'Guaranteed A in Econ',            'I will do your econ homework for you.',                                                  9,    30, 'Online',    'Rejected', 1, '2026-10-10 12:00:00', 'Offers to complete graded work, which violates academic integrity rules.'),
-- withdrawn by its own tutor: the remover (account 4) is recorded as the reviewer
(10, 4,  'ECON 102 Weekly Office Hours',    'Drop-in style help with macroeconomics problem sets.',                                   10,   60, 'Online',    'Removed',  4,    '2026-11-12 08:00:00', NULL);

-- Tag-only search: "Exam Prep" is a tag on listing 3, not in its title or description
INSERT INTO TUTOR_LISTING_TAG (tutor_listing_id, tag_id) VALUES
(1, 3), (1, 9),
(2, 16), (2, 8),
(3, 1), (3, 10),
(4, 6),
(5, 14), (5, 4),
(6, 5),
(7, 14),
(8, 14),
(10, 1);

-- ---------------------------------------------------------------------
-- AVAILABILITY
-- Each row is one date (Once) or a repeating pattern from start_date
-- (Daily, Weekly, Biweekly) until end_date; NULL end_date = no end.
-- tutor_listing_id NULL = the tutor's general availability.
-- ---------------------------------------------------------------------
INSERT INTO AVAILABILITY (availability_id, tutor_account_id, tutor_listing_id, start_date, start_time, end_time, recurrence, end_date) VALUES
-- general availability (fall semester)
(1,  2,  NULL, '2026-08-24', '14:00:00', '17:00:00', 'Weekly',   '2026-12-18'),  -- Mondays
(2,  2,  NULL, '2026-08-26', '14:00:00', '17:00:00', 'Weekly',   '2026-12-18'),  -- Wednesdays
(3,  3,  NULL, '2026-08-25', '10:00:00', '13:00:00', 'Weekly',   '2026-12-18'),  -- Tuesdays
(4,  4,  NULL, '2026-08-28', '09:00:00', '12:00:00', 'Weekly',   NULL),          -- Fridays, no end
(5,  5,  NULL, '2026-08-29', '11:00:00', '15:00:00', 'Biweekly', NULL),          -- every other Saturday
(6,  13, NULL, '2026-08-25', '13:00:00', '16:00:00', 'Weekly',   '2026-12-18'),  -- Tuesdays
(7,  14, NULL, '2026-08-27', '15:00:00', '18:00:00', 'Weekly',   '2026-12-18'),  -- Thursdays
-- listing schedules
(8,  2,  1,    '2026-11-18', '18:00:00', '20:00:00', 'Weekly',   '2026-12-16'),  -- Wednesdays
(9,  2,  2,    '2026-11-22', '10:00:00', '12:00:00', 'Once',     NULL),
(10, 3,  3,    '2026-11-19', '15:00:00', '17:00:00', 'Weekly',   '2026-12-17'),  -- Thursdays
(11, 4,  4,    '2026-11-17', '18:00:00', '20:00:00', 'Biweekly', '2026-12-15'),  -- every other Tuesday
(12, 5,  5,    '2026-11-23', '13:00:00', '16:00:00', 'Daily',    '2026-11-28'),  -- 26th and 27th are blocked
(13, 13, 6,    '2026-11-18', '13:00:00', '15:00:00', 'Weekly',   '2026-12-16'),  -- Wednesdays
(14, 14, 7,    '2026-11-21', '11:00:00', '12:00:00', 'Biweekly', NULL);          -- every other Saturday, no end

-- ---------------------------------------------------------------------
-- BLOCKED_DATE  (campus holidays; no sessions offered or requested)
-- ---------------------------------------------------------------------
INSERT INTO BLOCKED_DATE (blocked_date, reason) VALUES
('2026-11-11', 'Veterans Day'),
('2026-11-26', 'Thanksgiving Break'),
('2026-11-27', 'Thanksgiving Break');

-- ---------------------------------------------------------------------
-- APPOINTMENT  (one of each status; past Completed ones get Reviews,
--               except 7; 4 is a direct appointment, inside general availability)
-- 7-10 are Maya Chen's (account 2) sessions as a student, one of each kind
-- her Student Dashboard shows: Completed with no review yet (Rate Tutor),
-- Completed and reviewed, Confirmed, and Requested. Each falls on a day its
-- listing offers.
-- ---------------------------------------------------------------------
INSERT INTO APPOINTMENT (appointment_id, student_account_id, tutor_account_id, tutor_listing_id, appointment_date, appointment_time, session_length, appointment_status) VALUES
(1,  7,  2,  1,    '2026-10-21', '18:00:00', 60, 'Completed'),
(2,  9,  3,  3,    '2026-10-22', '15:00:00', 60, 'Completed'),
(3,  11, 5,  5,    '2026-10-25', '13:00:00', 60, 'Completed'),
(4,  7,  2,  NULL, '2026-11-16', '14:00:00', 60, 'Confirmed'),
(5,  8,  4,  4,    '2026-12-15', '18:00:00', 60, 'Requested'),
(6,  10, 2,  2,    '2026-11-22', '10:00:00', 60, 'Cancelled'),
(7,  2,  3,  3,    '2026-11-19', '15:00:00', 60, 'Completed'),   -- not reviewed yet
(8,  2,  5,  5,    '2026-11-24', '13:00:00', 60, 'Completed'),
(9,  2,  3,  3,    '2026-12-17', '15:00:00', 60, 'Confirmed'),
(10, 2,  13, 6,    '2026-12-16', '13:00:00', 60, 'Requested');

-- ---------------------------------------------------------------------
-- REVIEW  (only Completed appointments; one per appointment;
--          one of each approval status; 4 is Maya Chen's review)
-- ---------------------------------------------------------------------
INSERT INTO REVIEW (review_id, appointment_id, review_rating, review_text, approval_status, reviewed_by_account_id, reviewed_date, rejection_reason) VALUES
(1, 1, 4, 'Really helpful with our Git workflow. Session went a little over time.',   'Approved', 1, '2026-10-22 09:00:00', NULL),
(2, 2, 5, 'Patient explanations, and the practice problems were exactly what I needed.', 'Pending',  NULL, NULL, NULL),
(3, 3, 1, 'Worst tutor ever, total waste of time!!! (contains personal attacks)',     'Rejected', 1, '2026-10-26 10:00:00', 'Review contains personal attacks and no constructive feedback.'),
(4, 8, 5, 'Great help restructuring my essay outline before the deadline.',             'Approved', 1, '2026-11-25 09:00:00', NULL);

-- ---------------------------------------------------------------------
-- MESSAGE  (student -> tutor, with at most one reply from the tutor on the
--           same row; reply_text and reply_date are both set or both NULL)
-- 1-3 replied, before the session each one led to; 4 not replied yet.
-- 2 was sent from the tutor's profile (no listing).
-- ---------------------------------------------------------------------
INSERT INTO MESSAGE (message_id, student_account_id, tutor_account_id, tutor_listing_id, message_text, message_date, reply_text, reply_date) VALUES
(1, 7,  2, 1,    'Hi! Could you help our team with sprint planning? Is the 21st at 6pm open?',             '2026-10-18 20:15:00',
    'Yes, the 21st at 6pm works. Bring your team repo and backlog.',                            '2026-10-19 09:00:00'),
(2, 7,  2, NULL, 'Could we meet Monday the 16th at 2pm to go over trees? That time is not on your listings.', '2026-11-12 10:05:00',
    'Monday the 16th at 2pm is in my general availability, so that works. See you then!',       '2026-11-12 18:40:00'),
(3, 9,  3, 3,    'Hello, I am struggling with derivatives and would like to book a Calculus I session.',  '2026-10-20 11:00:00',
    'Happy to help. Request the 22nd at 3pm and we will start with the limit definition.',      '2026-10-20 16:10:00'),
(4, 10, 2, 2,    'Could we do a mock interview on the 22nd at 10am?',                                     '2026-11-10 17:20:00',
    NULL, NULL);
