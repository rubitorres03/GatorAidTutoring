// Account and Tutor Profile data for the logged-in user.
// Reads and writes the in-memory mock tables in data/mockDb.js; when the
// backend is ready only these function bodies change.

import {
    TAG,
    TUTOR_PROFILE,
    TUTOR_PROFILE_COURSE,
    TUTOR_PROFILE_TAG,
    allCoursesWithCodes,
    findAccount,
    findTutorProfile,
    tagOption,
} from "../data/mockDb";
import { modalities } from "../data/mockListingFormOptions";
import { getCurrentAccountId } from "./currentAccount";
import { fakeNetworkDelay } from "./fakeNetwork";

export const TUTOR_BIO_MAX = 500;

// The logged-in account's Tutor Profile with its course and tag ids, or null.
// Later: GET /api/me/tutor-profile
export async function getMyTutorProfile() {
    await fakeNetworkDelay(200);

    const accountId = getCurrentAccountId();
    const profile = findTutorProfile(accountId);

    if (!profile) {
        return null;
    }

    return {
        ...profile,
        course_ids: TUTOR_PROFILE_COURSE.filter((row) => row.tutor_account_id === accountId).map((row) => row.course_id),
        tag_ids: TUTOR_PROFILE_TAG.filter((row) => row.tutor_account_id === accountId).map((row) => row.tag_id),
    };
}

// The logged-in account's basic profile (name, email, role, major, bio), or null.
// Later: GET /api/me
export async function getMyAccountProfile() {
    await fakeNetworkDelay(200);

    const account = findAccount(getCurrentAccountId());

    if (!account) {
        return null;
    }

    return {
        account_id: account.account_id,
        name: account.name,
        sfsu_email: account.sfsu_email,
        role: account.role,
        major: account.major,
        account_bio: account.account_bio,
        profile_picture: account.profile_picture || null,
    };
}

// Courses, tags, and modalities for the Create Tutor Profile form.
export async function getTutorProfileFormOptions() {
    return {
        courses: allCoursesWithCodes(),
        tags: TAG.map(tagOption),
        modalities,
    };
}

// Checks a Tutor Profile before it is submitted (M2 §2.2.2).
// Returns { field: message }; empty means valid.
export function validateTutorProfile({ tutor_profile_bio, session_modality, course_ids, tag_ids }) {
    const errors = {};
    const bio = tutor_profile_bio.trim();
    const subjectTagIds = TAG.filter((tag) => tag.tag_category === "Subject").map((tag) => tag.tag_id);

    if (!bio) {
        errors.bio = "Write a short tutoring biography.";
    } else if (bio.length > TUTOR_BIO_MAX) {
        errors.bio = `Keep the biography to ${TUTOR_BIO_MAX} characters or fewer.`;
    }

    if (!session_modality) {
        errors.modality = "Choose how you prefer to hold sessions.";
    }

    if (tag_ids.length === 0) {
        errors.tags = "Choose at least one tag that describes your tutoring.";
    }

    if (course_ids.length === 0 && !tag_ids.some((id) => subjectTagIds.includes(id))) {
        errors.courses = "Choose at least one course, or a Subject tag such as Writing.";
    }

    return errors;
}

// Creates the logged-in student's one Tutor Profile (FR 7). It starts
// Pending and becomes public once an administrator approves it.
// Later: POST /api/me/tutor-profile
export async function createTutorProfile(profile) {
    await fakeNetworkDelay(600);

    const accountId = getCurrentAccountId();
    const account = findAccount(accountId);

    if (!account || account.role !== "Student") {
        throw new Error("Only student accounts can apply to be a tutor.");
    }
    if (findTutorProfile(accountId)) {
        throw new Error("You already have a tutor profile.");
    }

    const errors = validateTutorProfile(profile);
    if (Object.keys(errors).length > 0) {
        throw new Error(Object.values(errors)[0]);
    }

    const row = {
        account_id: accountId,
        tutor_profile_bio: profile.tutor_profile_bio.trim(),
        session_modality: profile.session_modality,
        approval_status: "Pending",
        reviewed_by_account_id: null,
        reviewed_date: null,
        rejection_reason: null,
    };

    TUTOR_PROFILE.push(row);
    profile.course_ids.forEach((courseId) => TUTOR_PROFILE_COURSE.push({ tutor_account_id: accountId, course_id: courseId }));
    profile.tag_ids.forEach((tagId) => TUTOR_PROFILE_TAG.push({ tutor_account_id: accountId, tag_id: tagId }));

    return { ...row, course_ids: [...profile.course_ids], tag_ids: [...profile.tag_ids] };
}
