import { useState } from "react";
import { Link } from "react-router-dom";
import "../stylesheet/ProfilePage.css";

function ProfilePage() {
    const profile = {
        account_id: 7,
        name: "Stuart Dent",
        sfsu_email: "student@sfsu.edu",
        role: "Student",
        profile_picture: null,
        profile_picture_type: null,
        major: "Economics",
        account_bio: "I'm a Freshmen Economics Major student, I am seeking a tutor we can help me further my knowledge."
    };

    const [activeView, setActiveView] = useState("student");

    // mock tutor profile which i set to null to simulate a student w/o one
    const tutorProfile = null;

    // ex. tutor profile for testing:
    // const tutorProfile = {
    //     tutor_profile_bio: "I tutor introductory economics and statistics courses.",
    //     session_modality: "Both",
    //     approval_status: "Pending"
    // };

    let profileContent;

    if (profile.profile_picture) {
        profileContent = (
            <img
                src={profile.profile_picture}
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
