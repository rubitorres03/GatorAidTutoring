import { useEffect, useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { getMyAccountProfile, getMyTutorProfile, getProfileOptions } from "../services/profileService";
import EditProfile from "../components/EditProfile";
import { useCurrentAccountId } from "../services/useCurrentAccountId";
import { DetailHeader, ProfileIdentity, DetailInformation, DetailDescription, CourseList, TagList, splitTags } from "../components/ProfileListingParts";

// The logged-in user's profile page. The "Student Profile" tab shows the
// account profile and the "Tutor Profile" tab shows the tutor profile. Uses the same tutor profile lookup as the
// Create Tutor Profile page, so both agree on whether a tutor profile exists.
function ProfilePage() {
    const accountId = useCurrentAccountId();
    const [searchParams, setSearchParams] = useSearchParams();
    let activeView = "student";
    if (searchParams.get("view") === "tutor") {
        activeView = "tutor";
    }

    function setActiveView(view) {
        const nextParams = new URLSearchParams(searchParams);
        if (view === "tutor") {
            nextParams.set("view", "tutor");
        } else {
            nextParams.delete("view");
        }
        setSearchParams(nextParams, { replace: true });
    }
    const [data, setData] = useState(null);
    const [loadError, setLoadError] = useState(false);
    const [showEdit, setShowEdit] = useState(false);
    const [pictureVersion, setPictureVersion] = useState(0);

    useEffect(() => {
        if (accountId === null) {
            return undefined;
        }

        let active = true;

        async function loadProfile() {
            try {
                const profileRequest = getMyAccountProfile();
                const tutorRequest = getMyTutorProfile();
                const optionsRequest = getProfileOptions();

                profileRequest.catch(() => {});
                tutorRequest.catch(() => {});
                optionsRequest.catch(() => {});

                const profile = await profileRequest;
                const tutorProfile = await tutorRequest;
                const options = await optionsRequest;

                if (active) {
                    setData({ accountId, profile, tutorProfile, options });
                    setLoadError(false);
                }
            } catch (error) {
                if (active) {
                    setLoadError(accountId);
                }
            }
        }

        loadProfile();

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

    const { profile, tutorProfile, options } = data;

    if (!profile) {
        return (
            <main className="detail-page">
                <p className="detail-status">Your account could not be found.</p>
            </main>
        );
    }

    function updateAccount(savedProfile) {
        setData((previous) => ({ ...previous, profile: savedProfile }));
    }

    function updateTutor(savedTutor) {
        setData((previous) => ({ ...previous, tutorProfile: savedTutor }));
    }

    function updatePicture(savedProfile) {
        updateAccount(savedProfile);
        setPictureVersion(Date.now());
    }

    let picture = profile.profile_picture_url;
    if (picture && pictureVersion > 0) {
        picture = `${picture}?v=${pictureVersion}`;
    }

    const isTutor = activeView === "tutor";
    let current = profile;
    const information = [["Major", profile.major], ["SFSU Email", profile.sfsu_email], ["Account Role", profile.role]];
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
            information.push(["Session Modality", tutorProfile.session_modality]);
            biography = tutorProfile.tutor_profile_bio;
        }
    }

    function getViewClass(view) {
        if (activeView === view) return "active";
        return "";
    }
    let courses;
    let selectedTags;
    if (current) {
        courses = current.courses;
        selectedTags = current.tags;
        if (isTutor) {
            courses = options.courses.filter((course) => current.course_ids.includes(course.course_id));
            selectedTags = options.tags.filter((tag) => current.tag_ids.includes(tag.tag_id));
        }
    }
    const [tags, accommodations] = splitTags(selectedTags);
    const canEdit = !isTutor || (tutorProfile && tutorProfile.approval_status === "Approved");
    let approvalStatus = "";
    if (isTutor && tutorProfile) {
        approvalStatus = tutorProfile.approval_status;
    }

    if (showEdit) {
        return (
            <EditProfile
                profile={profile}
                tutorProfile={tutorProfile}
                options={options}
                isTutor={isTutor}
                picture={picture}
                onAccountSave={updateAccount}
                onTutorSave={updateTutor}
                onPictureSave={updatePicture}
                onClose={() => setShowEdit(false)}
            />
        );
    }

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
                <section className="detail-card detail-combined detail-profile-header">
                    <ProfileIdentity name={profile.name} picture={picture}
                        approvalStatus={approvalStatus} headerDetails={<DetailInformation items={information} />}>
                        {canEdit && (
                            <button type="button" className="detail-button" onClick={() => setShowEdit(true)}>
                                Edit Profile
                            </button>
                        )}
                        {isTutor && tutorProfile && !canEdit && (
                            <p className="detail-status">
                                Not Approved Tutor | Become a Tutor First
                            </p>
                        )}
                    </ProfileIdentity>
                    <div className="detail-body">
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
                    <div className="detail-grid detail-profile-grid">
                        <CourseList title={courseTitle} courses={courses} />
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
