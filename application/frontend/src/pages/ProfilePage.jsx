import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { getMyAccountProfile, getMyTutorProfile } from "../services/profileService";
import { useCurrentAccountId } from "../services/useCurrentAccountId";
import { DetailHeader, ProfileIdentity, DetailInformation, DetailDescription, CourseList, TagList, splitTags } from "../components/ProfileListingParts";

function ProfilePage() {
    const accountId = useCurrentAccountId();
    const [activeView, setActiveView] = useState("student");
    const [data, setData] = useState(null);
    const [loadError, setLoadError] = useState(false);

    useEffect(() => {
        if (accountId === null) {
            return undefined;
        }

        let active = true;

        Promise.all([getMyAccountProfile(), getMyTutorProfile()])
            .then(([profile, tutorProfile]) => {
                if (active) {
                    setData({ accountId, profile, tutorProfile });
                }
            })
            .catch(() => {
                if (active) {
                    setLoadError(accountId);
                }
            });

        return () => {
            active = false;
        };
    }, [accountId]);

    // A logged-out visitor has no profile to show, so they are sent to log in
    if (accountId === null) {
        return <Navigate to="/login" replace />;
    }

    if (loadError === accountId && accountId !== null) {
        return (
            <main className="detail-page">
                <p className="detail-status" role="alert">We could not load your profile. Please refresh the page or log in again.</p>
            </main>
        );
    }

    if (!data || data.accountId !== accountId) {
        return (
            <main className="detail-page">
                <p className="detail-status" role="status">Loading your profile...</p>
            </main>
        );
    }

    const { profile, tutorProfile } = data;

    if (!profile) {
        return (
            <main className="detail-page">
                <p className="detail-status">Your account could not be found.</p>
            </main>
        );
    }

    const isTutor = activeView === "tutor";
    let current = profile;
    let information = [["SFSU Email", profile.sfsu_email], ["Account Role", profile.role]];
    let bioTitle = "About Me";
    let biography = profile.account_bio;
    let courseTitle = "My Courses";
    let tagTitle = "My Tags";
    let accommodationTitle = "Accommodations";

    if (isTutor) {
        current = tutorProfile;
        bioTitle = "Tutor Biography";
        courseTitle = "Courses Offered";
        tagTitle = "Tutor Tags";
        accommodationTitle = "Accommodations Offered";
        if (tutorProfile) {
            information = [["Application Status", tutorProfile.approval_status], ["Session Modality", tutorProfile.session_modality]];
            biography = tutorProfile.tutor_profile_bio;
        }
    }

    function getViewClass(view) {
        if (activeView === view) return "active";
        return "";
    }
    const [tags, accommodations] = splitTags(current?.tags);

    return (
        <main className="detail-page">
            <DetailHeader title="My Profile" subtitle="Welcome to your GatorAid profile!" />

            <div className="detail-container">

                <div className="detail-toggle" role="group" aria-label="Profile view">
                    {["student", "tutor"].map((view) => (
                        <button key={view} type="button" aria-pressed={activeView === view}
                            className={getViewClass(view)}
                            onClick={() => setActiveView(view)}>{view === "student" && "Student Profile"}{view === "tutor" && "Tutor Profile"}</button>
                    ))}
                </div>

                <section className="detail-card detail-combined">
                    <ProfileIdentity name={profile.name} major={"Major: " + profile.major} picture={profile.profile_picture_url}>
                        <Link to="/profile/edit" className="detail-button">Edit Profile</Link>
                    </ProfileIdentity>
                    <div className="detail-body">
                        <DetailInformation items={information} />
                        {(!isTutor || tutorProfile) && <DetailDescription title={bioTitle} description={biography} />}
                    </div>
                </section>

                {isTutor && !tutorProfile && (
                    <section className="detail-card detail-cta">
                        <h2>Become a Tutor</h2><p>Apply to become a tutor on GatorAid!</p>
                        <Link to="/profile/tutor/create" className="detail-button">Create Tutor Profile</Link>
                    </section>
                )}

                {(!isTutor || tutorProfile) && (
                    <div className="detail-grid">
                        <CourseList title={courseTitle} courses={current?.courses} />
                        <section className="detail-card">
                            <TagList title={tagTitle} tags={tags} />
                            <TagList title={accommodationTitle} tags={accommodations} />
                        </section>
                    </div>
                )}
                
            </div>
        </main>
    );
}

export default ProfilePage;
