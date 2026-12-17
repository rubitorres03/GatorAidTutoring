// Only a tutor whose tutor profile is Approved may create listings. The
// server refuses everyone else, so the frontend stops them before they fill
// in the form instead of after they submit it.
export function canCreateListings(tutorProfile) {
    return tutorProfile?.approval_status === "Approved";
}

// What to tell a tutor whose tutor profile is not Approved.
export function listingBlockedMessage(approvalStatus) {
    if (approvalStatus === "Pending") {
        return "You haven't been approved for tutoring yet. You can create listings once a moderator approves your tutor profile.";
    }
    return "You haven't been approved for tutoring, so you can't create listings.";
}
