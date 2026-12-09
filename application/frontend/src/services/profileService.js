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
    const response = await fetch("/api/me/tutor-profile", {
        credentials: "include",
    });

    if (!response.ok) {
        throw new Error("Unable to load your tutor profile.");
    }

    return response.json();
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
    const response = await fetch("/api/me/tutor-profile/options", {
        credentials: "include",
    });

    if (!response.ok) {
        throw new Error("Unable to load tutor profile options.");
    }

    return response.json();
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
    const response = await fetch("/api/me/tutor-profile", {
        method: "POST",
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(profile),
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(
            result.error || "Unable to submit tutor application."
        );
    }

    return result.profile;
}

