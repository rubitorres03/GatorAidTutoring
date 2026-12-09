// Account and Tutor Profile data for the logged-in user, from the backend API.
// validateTutorProfile() still reads the tag categories from data/mockDb.js.

import { TAG } from "../data/mockDb";

export const TUTOR_BIO_MAX = 500;

// The logged-in account's Tutor Profile with its course and tag ids, or null.
// A logged-out visitor (401) has no tutor profile, so that also returns null.
// Any other failure throws, so an outage is not mistaken for "no profile".
export async function getMyTutorProfile() {
    const response = await fetch("/api/me/tutor-profile", {
        credentials: "include",
    });

    if (response.status === 401) {
        return null;
    }

    if (!response.ok) {
        throw new Error("Unable to load your tutor profile.");
    }

    return response.json();
}


// The logged-in account's full account profile: name, email, role, major,
// bio, picture URL, and its courses and tags. Null for a logged-out visitor (401).
export async function getMyAccountProfile() {
    const response = await fetch("/api/me", {
        credentials: "include",
    });

    if (response.status === 401) {
        return null;
    }

    if (!response.ok) {
        throw new Error("Unable to load your profile.");
    }

    return response.json();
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


// Checks a Tutor Profile before it is submitted: a bio of 1 to 500 characters,
// a modality, at least one tag, and at least one course or Subject tag.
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

// Creates the logged-in student's one Tutor Profile. It starts
// Pending and becomes public once an administrator approves it.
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

