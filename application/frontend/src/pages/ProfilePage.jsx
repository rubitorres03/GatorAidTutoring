import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { getMyAccountProfile, getMyTutorProfile } from "../services/profileService";
import { useCurrentAccountId } from "../services/useCurrentAccountId";
import "../stylesheet/ProfilePage.css";

// The logged-in user's profile page. The "Student Profile" tab shows the
// account profile and the "Tutor Profile" tab shows the tutor profile. Uses the same tutor profile lookup as the
// Create Tutor Profile page, so both agree on whether a tutor profile exists.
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
                    setData({ profile, tutorProfile });
                }
            })
            .catch(() => {
                if (active) {
                    setLoadError(true);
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

    if (loadError) {
        return (
            <main className="profile-page">
                <p className="profile-loading" role="alert">We could not load your profile. Please refresh the page or log in again.</p>
            </main>
        );
    }

    if (!data) {
        return (
            <main className="profile-page">
                <p className="profile-loading" role="status">Loading your profile...</p>
            </main>
        );
    }

    const { profile, tutorProfile } = data;

    if (!profile) {
        return (
            <main className="profile-page">
                <p className="profile-loading">Your account could not be found.</p>
            </main>
        );
    }

    let profileContent;

    if (profile.profile_picture_url) {
        profileContent = (
            <img
                src={profile.profile_picture_url}
                alt={`${profile.name}'s profile`}
            />
        );
    } else {
        profileContent = (
            <span>{profile.name.charAt(0)}</span>
        );
    }

    return (
        <main className="profile-page">
            <header>
                <div className="profile-container">
                    <div>
                        <div className="profile-name-row">
                            <h1>{profile.name}</h1>

                            <Link
                                to="/profile/edit"
                                className="edit-profile-icon"
                                aria-label="Edit profile"
                                title="Edit profile"
                            >
                                ✎
                            </Link>
                        </div>

                        <p>{profile.major || "Major not given"}</p>
                        <span>{profile.role}</span>
                    </div>

                    <div className="profile-picture">
                        {profileContent}
                    </div>
                </div>
            </header>

            <div className="profile-view-toggle">
                <button
                    type="button"
                    className={activeView === "student" ? "active" : ""}
                    onClick={() => setActiveView("student")}
                    aria-pressed={activeView === "student"}
                >
                    Student Profile
                </button>

                <button
                    type="button"
                    className={activeView === "tutor" ? "active" : ""}
                    onClick={() => setActiveView("tutor")}
                    aria-pressed={activeView === "tutor"}
                >
                    Tutor Profile
                </button>
            </div>

            {activeView === "student" && (
                <>
                    <section>
                        <h2>About Me</h2>
                        <p>{profile.account_bio || "No Bio"}</p>
                    </section>

                    <section>
                        <h2>Profile Information</h2>

                        <div className="profile-info">
                            <div>
                                <h3>Full Name</h3>
                                <p>{profile.name}</p>
                            </div>

                            <div>
                                <h3>Account Role</h3>
                                <p>{profile.role}</p>
                            </div>

                            <div>
                                <h3>SFSU Email</h3>
                                <p>{profile.sfsu_email}</p>
                            </div>

                            <div>
                                <h3>Major</h3>
                                <p>{profile.major || "Major not given"}</p>
                            </div>
                        </div>
                    </section>
                </>
            )}

            {activeView === "tutor" && (
                tutorProfile ? (
                    <>
                        <section>
                            <h2>Tutor Biography</h2>
                            <p>{tutorProfile.tutor_profile_bio}</p>
                        </section>

                        <section>
                            <h2>Tutor Information</h2>

                            <div className="profile-info">
                                <div>
                                    <h3>Session Modality</h3>
                                    <p>{tutorProfile.session_modality}</p>
                                </div>

                                <div>
                                    <h3>Application Status</h3>
                                    <p>{tutorProfile.approval_status}</p>
                                </div>
                            </div>
                        </section>
                    </>
                ) : (
                    <section className="no-tutor-profile">
                        <h2>Become a Tutor</h2>

                        <p>
                            You haven't created a tutor profile yet.
                            Apply to become a tutor on GatorAid!
                        </p>

                        <Link
                            to="/profile/tutor/create"
                            className="create-tutor-profile-link"
                        >
                            Create Tutor Profile
                        </Link>
                    </section>
                )
            )}
        </main>
    );
}

export default ProfilePage;
