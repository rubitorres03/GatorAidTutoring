-- =====================================================================
-- team_app schema
-- 16 tables. Target: MySQL 8.0.16+ (CHECK constraints are enforced).
-- Safe to rerun: drops and recreates every table (mock data only).
-- =====================================================================

USE team_app;

-- ---------------------------------------------------------------------
-- Drop existing tables (FK checks off so order doesn't matter)
-- ---------------------------------------------------------------------
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS MESSAGE;
DROP TABLE IF EXISTS CONVERSATION;   -- removed design; dropped if left over
DROP TABLE IF EXISTS REVIEW;
DROP TABLE IF EXISTS APPOINTMENT;
DROP TABLE IF EXISTS TUTOR_LISTING_TAG;
DROP TABLE IF EXISTS TUTOR_PROFILE_TAG;
DROP TABLE IF EXISTS TUTOR_PROFILE_COURSE;
DROP TABLE IF EXISTS ACCOUNT_TAG;
DROP TABLE IF EXISTS ACCOUNT_COURSE;
DROP TABLE IF EXISTS AVAILABILITY;
DROP TABLE IF EXISTS TUTOR_LISTING;
DROP TABLE IF EXISTS TAG;
DROP TABLE IF EXISTS COURSE;
DROP TABLE IF EXISTS DEPARTMENT;
DROP TABLE IF EXISTS TUTOR_PROFILE;
DROP TABLE IF EXISTS ACCOUNT;
DROP TABLE IF EXISTS BLOCKED_DATE;

SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------------------
-- Account
-- ---------------------------------------------------------------------
CREATE TABLE ACCOUNT (
    account_id            INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    name                  VARCHAR(50)   NOT NULL,
    sfsu_email            VARCHAR(255)  NOT NULL,
    password_hash         VARCHAR(255)  NOT NULL,
    role                  ENUM('Student', 'Administrator') NOT NULL DEFAULT 'Student',
    account_status        ENUM('Active', 'Removed') NOT NULL DEFAULT 'Active',
    profile_picture       MEDIUMBLOB    NULL,      -- JPEG or PNG, up to 10 MB
    profile_picture_type  ENUM('image/jpeg', 'image/png') NULL,
    profile_picture_thumbnail BLOB NULL,          -- small JPEG copy, max 200 px, for lists
    major                 VARCHAR(100)  NULL,
    account_bio           VARCHAR(500)  NULL,

    PRIMARY KEY (account_id),
    CONSTRAINT uq_account_email UNIQUE (sfsu_email),
    CONSTRAINT chk_account_email CHECK (sfsu_email LIKE '%@sfsu.edu'),
    -- picture and its format are stored together or not at all
    CONSTRAINT chk_account_picture_type
        CHECK ((profile_picture IS NULL) = (profile_picture_type IS NULL)),
    -- thumbnail is stored exactly when a picture is
    CONSTRAINT chk_account_picture_thumbnail
        CHECK ((profile_picture IS NULL) = (profile_picture_thumbnail IS NULL)),
    CONSTRAINT chk_account_picture_size
        CHECK (profile_picture IS NULL OR OCTET_LENGTH(profile_picture) <= 10485760)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- ---------------------------------------------------------------------
-- Tutor Profile (shares its Account's ID)
-- ---------------------------------------------------------------------
CREATE TABLE TUTOR_PROFILE (
    account_id              INT UNSIGNED  NOT NULL,
    tutor_profile_bio    VARCHAR(500)  NOT NULL,
    session_modality     ENUM('Online', 'In Person', 'Both') NULL,
    approval_status      ENUM('Pending', 'Approved', 'Rejected', 'Removed') NOT NULL DEFAULT 'Pending',
    reviewed_by_account_id  INT UNSIGNED  NULL,
    reviewed_date        DATETIME      NULL,
    rejection_reason     VARCHAR(500)  NULL,

    PRIMARY KEY (account_id),
    CONSTRAINT fk_tutor_profile_account
        FOREIGN KEY (account_id) REFERENCES ACCOUNT (account_id),
    CONSTRAINT fk_tutor_profile_reviewer
        FOREIGN KEY (reviewed_by_account_id) REFERENCES ACCOUNT (account_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- ---------------------------------------------------------------------
-- Department
-- ---------------------------------------------------------------------
CREATE TABLE DEPARTMENT (
    department_id            INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    department_abbreviation  VARCHAR(10)   NOT NULL,
    department_name          VARCHAR(100)  NOT NULL,

    PRIMARY KEY (department_id),
    CONSTRAINT uq_department_abbreviation UNIQUE (department_abbreviation)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- ---------------------------------------------------------------------
-- Course
-- ---------------------------------------------------------------------
CREATE TABLE COURSE (
    course_id      INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    department_id  INT UNSIGNED  NOT NULL,
    course_number  VARCHAR(10)   NOT NULL,   -- text, e.g. '648' or '210L'
    course_name    VARCHAR(150)  NOT NULL,

    PRIMARY KEY (course_id),
    CONSTRAINT uq_course_dept_number UNIQUE (department_id, course_number),
    CONSTRAINT fk_course_department
        FOREIGN KEY (department_id) REFERENCES DEPARTMENT (department_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- ---------------------------------------------------------------------
-- Tag
-- ---------------------------------------------------------------------
CREATE TABLE TAG (
    tag_id        INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    tag_name      VARCHAR(50)   NOT NULL,
    tag_category  ENUM('Academic Preference', 'Tutoring Preference',
                       'Expertise', 'Accommodation', 'Subject') NOT NULL,

    PRIMARY KEY (tag_id),
    CONSTRAINT uq_tag_category_name UNIQUE (tag_category, tag_name)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- ---------------------------------------------------------------------
-- Tutor Listing
-- ---------------------------------------------------------------------
CREATE TABLE TUTOR_LISTING (
    tutor_listing_id     INT UNSIGNED       NOT NULL AUTO_INCREMENT,
    tutor_account_id        INT UNSIGNED       NOT NULL,
    title                VARCHAR(100)       NOT NULL,
    description          VARCHAR(600)       NOT NULL,
    course_id            INT UNSIGNED       NULL,      -- NULL = topic-only listing
    session_length       SMALLINT UNSIGNED  NOT NULL,  -- minutes
    session_modality     ENUM('Online', 'In Person', 'Both') NOT NULL,
    approval_status      ENUM('Pending', 'Approved', 'Rejected', 'Removed') NOT NULL DEFAULT 'Pending',
    reviewed_by_account_id  INT UNSIGNED       NULL,
    reviewed_date        DATETIME           NULL,
    rejection_reason     VARCHAR(500)       NULL,

    PRIMARY KEY (tutor_listing_id),
    CONSTRAINT fk_tutor_listing_tutor
        FOREIGN KEY (tutor_account_id) REFERENCES TUTOR_PROFILE (account_id),
    CONSTRAINT fk_tutor_listing_course
        FOREIGN KEY (course_id) REFERENCES COURSE (course_id),
    CONSTRAINT fk_tutor_listing_reviewer
        FOREIGN KEY (reviewed_by_account_id) REFERENCES ACCOUNT (account_id),
    CONSTRAINT chk_tutor_listing_title   CHECK (CHAR_LENGTH(TRIM(title)) > 0),
    CONSTRAINT chk_tutor_listing_length  CHECK (session_length > 0)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- ---------------------------------------------------------------------
-- Availability
-- ---------------------------------------------------------------------
CREATE TABLE AVAILABILITY (
    availability_id   INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    tutor_account_id  INT UNSIGNED  NOT NULL,
    tutor_listing_id  INT UNSIGNED  NULL,   -- NULL = tutor's general availability
    start_date        DATE          NOT NULL,   -- first occurrence; its weekday repeats for Weekly/Biweekly
    start_time        TIME          NOT NULL,
    end_time          TIME          NOT NULL,
    recurrence        ENUM('Once', 'Daily', 'Weekly', 'Biweekly') NOT NULL DEFAULT 'Once',
    end_date          DATE          NULL,       -- last possible date; NULL = no end

    PRIMARY KEY (availability_id),
    CONSTRAINT fk_availability_tutor
        FOREIGN KEY (tutor_account_id) REFERENCES TUTOR_PROFILE (account_id),
    CONSTRAINT fk_availability_listing
        FOREIGN KEY (tutor_listing_id) REFERENCES TUTOR_LISTING (tutor_listing_id),
    CONSTRAINT chk_availability_time_order
        CHECK (end_time > start_time),
    -- a one-time row has no end date
    CONSTRAINT chk_availability_once_no_end
        CHECK (recurrence <> 'Once' OR end_date IS NULL),
    CONSTRAINT chk_availability_date_order
        CHECK (end_date IS NULL OR end_date >= start_date)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- ---------------------------------------------------------------------
-- Account Course (junction)
-- ---------------------------------------------------------------------
CREATE TABLE ACCOUNT_COURSE (
    account_id    INT UNSIGNED  NOT NULL,
    course_id  INT UNSIGNED  NOT NULL,

    PRIMARY KEY (account_id, course_id),
    CONSTRAINT fk_account_course_account
        FOREIGN KEY (account_id) REFERENCES ACCOUNT (account_id) ON DELETE CASCADE,
    CONSTRAINT fk_account_course_course
        FOREIGN KEY (course_id) REFERENCES COURSE (course_id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- ---------------------------------------------------------------------
-- Account Tag (junction)
-- ---------------------------------------------------------------------
CREATE TABLE ACCOUNT_TAG (
    account_id  INT UNSIGNED  NOT NULL,
    tag_id   INT UNSIGNED  NOT NULL,

    PRIMARY KEY (account_id, tag_id),
    CONSTRAINT fk_account_tag_account
        FOREIGN KEY (account_id) REFERENCES ACCOUNT (account_id) ON DELETE CASCADE,
    CONSTRAINT fk_account_tag_tag
        FOREIGN KEY (tag_id) REFERENCES TAG (tag_id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- ---------------------------------------------------------------------
-- Tutor Profile Course (junction)
-- ---------------------------------------------------------------------
CREATE TABLE TUTOR_PROFILE_COURSE (
    tutor_account_id  INT UNSIGNED  NOT NULL,
    course_id      INT UNSIGNED  NOT NULL,

    PRIMARY KEY (tutor_account_id, course_id),
    CONSTRAINT fk_tutor_profile_course_tutor
        FOREIGN KEY (tutor_account_id) REFERENCES TUTOR_PROFILE (account_id) ON DELETE CASCADE,
    CONSTRAINT fk_tutor_profile_course_course
        FOREIGN KEY (course_id) REFERENCES COURSE (course_id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- ---------------------------------------------------------------------
-- Tutor Profile Tag (junction)
-- ---------------------------------------------------------------------
CREATE TABLE TUTOR_PROFILE_TAG (
    tutor_account_id  INT UNSIGNED  NOT NULL,
    tag_id         INT UNSIGNED  NOT NULL,

    PRIMARY KEY (tutor_account_id, tag_id),
    CONSTRAINT fk_tutor_profile_tag_tutor
        FOREIGN KEY (tutor_account_id) REFERENCES TUTOR_PROFILE (account_id) ON DELETE CASCADE,
    CONSTRAINT fk_tutor_profile_tag_tag
        FOREIGN KEY (tag_id) REFERENCES TAG (tag_id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- ---------------------------------------------------------------------
-- Tutor Listing Tag (junction)
-- ---------------------------------------------------------------------
CREATE TABLE TUTOR_LISTING_TAG (
    tutor_listing_id  INT UNSIGNED  NOT NULL,
    tag_id            INT UNSIGNED  NOT NULL,

    PRIMARY KEY (tutor_listing_id, tag_id),
    CONSTRAINT fk_tutor_listing_tag_listing
        FOREIGN KEY (tutor_listing_id) REFERENCES TUTOR_LISTING (tutor_listing_id) ON DELETE CASCADE,
    CONSTRAINT fk_tutor_listing_tag_tag
        FOREIGN KEY (tag_id) REFERENCES TAG (tag_id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- ---------------------------------------------------------------------
-- Appointment
-- ---------------------------------------------------------------------
CREATE TABLE APPOINTMENT (
    appointment_id      INT UNSIGNED       NOT NULL AUTO_INCREMENT,
    student_account_id     INT UNSIGNED       NOT NULL,
    tutor_account_id       INT UNSIGNED       NOT NULL,
    tutor_listing_id    INT UNSIGNED       NULL,      -- NULL = direct appointment
    appointment_date    DATE               NOT NULL,
    appointment_time    TIME               NOT NULL,
    session_length      SMALLINT UNSIGNED  NOT NULL,  -- minutes
    appointment_status  ENUM('Requested', 'Confirmed', 'Cancelled', 'Completed') NOT NULL DEFAULT 'Requested',

    PRIMARY KEY (appointment_id),
    CONSTRAINT fk_appointment_student
        FOREIGN KEY (student_account_id) REFERENCES ACCOUNT (account_id),
    CONSTRAINT fk_appointment_tutor
        FOREIGN KEY (tutor_account_id) REFERENCES TUTOR_PROFILE (account_id),
    CONSTRAINT fk_appointment_listing
        FOREIGN KEY (tutor_listing_id) REFERENCES TUTOR_LISTING (tutor_listing_id),
    CONSTRAINT chk_appointment_different_accounts CHECK (student_account_id <> tutor_account_id),
    CONSTRAINT chk_appointment_length          CHECK (session_length > 0)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- ---------------------------------------------------------------------
-- Review
-- ---------------------------------------------------------------------
CREATE TABLE REVIEW (
    review_id            INT UNSIGNED      NOT NULL AUTO_INCREMENT,
    appointment_id       INT UNSIGNED      NOT NULL,
    review_rating        TINYINT UNSIGNED  NOT NULL,
    review_text          VARCHAR(600)      NULL,
    approval_status      ENUM('Pending', 'Approved', 'Rejected', 'Removed') NOT NULL DEFAULT 'Pending',
    reviewed_by_account_id  INT UNSIGNED      NULL,
    reviewed_date        DATETIME          NULL,
    rejection_reason     VARCHAR(500)      NULL,

    PRIMARY KEY (review_id),
    CONSTRAINT uq_review_appointment UNIQUE (appointment_id),   -- one Review per Appointment
    CONSTRAINT fk_review_appointment
        FOREIGN KEY (appointment_id) REFERENCES APPOINTMENT (appointment_id),
    CONSTRAINT fk_review_reviewer
        FOREIGN KEY (reviewed_by_account_id) REFERENCES ACCOUNT (account_id),
    CONSTRAINT chk_review_rating CHECK (review_rating BETWEEN 1 AND 5)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- ---------------------------------------------------------------------
-- Message  (student -> tutor, with at most one reply from the tutor;
--           the reply is stored on the same row, so no further chat)
-- ---------------------------------------------------------------------
CREATE TABLE MESSAGE (
    message_id          INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    student_account_id  INT UNSIGNED  NOT NULL,
    tutor_account_id    INT UNSIGNED  NOT NULL,
    tutor_listing_id    INT UNSIGNED  NULL,      -- NULL = sent from the tutor's profile
    message_text        VARCHAR(600)  NOT NULL,
    message_date        DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    reply_text          VARCHAR(600)  NULL,      -- NULL = the tutor has not replied yet
    reply_date          DATETIME      NULL,

    PRIMARY KEY (message_id),
    CONSTRAINT fk_message_student
        FOREIGN KEY (student_account_id) REFERENCES ACCOUNT (account_id),
    CONSTRAINT fk_message_tutor
        FOREIGN KEY (tutor_account_id) REFERENCES TUTOR_PROFILE (account_id),
    CONSTRAINT fk_message_listing
        FOREIGN KEY (tutor_listing_id) REFERENCES TUTOR_LISTING (tutor_listing_id),
    CONSTRAINT chk_message_different_accounts CHECK (student_account_id <> tutor_account_id),
    CONSTRAINT chk_message_text CHECK (CHAR_LENGTH(TRIM(message_text)) > 0),
    -- A reply's text and date are set together: both NULL or both filled in
    CONSTRAINT chk_message_reply_pair
        CHECK ((reply_text IS NULL) = (reply_date IS NULL)),
    -- A reply, when present, cannot be empty or only whitespace
    CONSTRAINT chk_message_reply_text
        CHECK (reply_text IS NULL OR CHAR_LENGTH(TRIM(reply_text)) > 0)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- ---------------------------------------------------------------------
-- Blocked Date  (no relationships; set by administrators)
-- ---------------------------------------------------------------------
CREATE TABLE BLOCKED_DATE (
    blocked_date  DATE          NOT NULL,
    reason        VARCHAR(100)  NOT NULL,

    PRIMARY KEY (blocked_date),
    CONSTRAINT chk_blocked_date_reason CHECK (CHAR_LENGTH(TRIM(reason)) > 0)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;
