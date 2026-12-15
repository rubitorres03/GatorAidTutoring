import Loading from "../components/Loading";
import { useEffect, useState, useRef } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { getMyAccountProfile, getMyTutorProfile, getProfileOptions } from "../services/profileService";
import { getTutorReviews } from "../services/reviewService";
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

    // This is for reviews
    const reviewScrollRef = useRef(null);
    const [reviews, setReviews] = useState([]);
    const [reviewsLoading, setReviewsLoading] = useState(true);
    const [reviewsError, setReviewsError] = useState("");
    
    let reviewTutorId = null;
    if (activeView === "tutor" && data && data.accountId === accountId && data.tutorProfile) {
        reviewTutorId = accountId;
    }

    useEffect(() => {
        if (reviewTutorId === null) {
            return undefined;
        }

        let active = true;
        setReviews([]);
        setReviewsLoading(true);
        setReviewsError("");

        async function loadReviews() {
            try {
                const result = await getTutorReviews(reviewTutorId);
                if (active) {
                    setReviews(result);
                }
            } catch (error) {
                if (active) {
                    setReviewsError(error.message);
                }
            } finally {
                if (active) {
                    setReviewsLoading(false);
                }
            }
        }

        loadReviews();
        return () => {
            active = false;
        };
    }, [reviewTutorId]);

    function scrollReviews(direction) {
        const container = reviewScrollRef.current;
        if (container) {
            const card = container.querySelector(".detail-review");
            if (card) {
                const gap = parseFloat(getComputedStyle(container).columnGap) || 0;
                container.scrollBy({ left: direction * (card.offsetWidth + gap) });
            }
        }
    }

    let averageRating = 0;
    if (reviews.length > 0) {
        let totalRating = 0;
        for (const review of reviews) {
            totalRating += Number(review.review_rating);
        }
        averageRating = totalRating / reviews.length;
    }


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
                <Loading />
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
            <DetailHeader
            eyebrow={isTutor
                ? "GATORAID · TUTOR"
                : "GATORAID · STUDENT"}
                title={isTutor ? "My Tutor Profile" : "My Profile"}
                subtitle={isTutor
                    ? "Manage your tutoring information, courses, and expertise."
                    : "Manage your personal and academic information."}
                    />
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
                {isTutor && tutorProfile && (
                    <section className="detail-card detail-reviews" aria-busy={reviewsLoading}>
                        <div className="detail-review-title">
                            <h2>Student Reviews</h2>
                            {!reviewsLoading && !reviewsError && reviews.length > 0 && (
                                <span className="detail-rating-box" aria-label={`Average rating ${averageRating.toFixed(1)} out of 5`}>
                                    <span aria-hidden="true">★</span> {averageRating.toFixed(1)} / 5
                                </span>
                            )}
                        </div>

                        {reviewsLoading && (
                            <Loading small />
                        )}

                        {reviewsError && (
                            <p className="detail-status" role="alert">{reviewsError}</p>
                        )}

                        {!reviewsLoading && !reviewsError && reviews.length === 0 && (
                            <p className="detail-empty">No approved reviews yet.</p>
                        )}

                        {!reviewsLoading && !reviewsError && reviews.length > 0 && (
                            <>
                                <div className="detail-review-controls">
                                    <button type="button" onClick={() => scrollReviews(-1)} aria-label="Previous reviews">←</button>
                                    <button type="button" onClick={() => scrollReviews(1)} aria-label="Next reviews">→</button>
                                </div>
                                <div className="detail-review-scroll" ref={reviewScrollRef} tabIndex={0} role="region" aria-label="Student reviews">
                                    {reviews.map((review) => {
                                        const rating = Number(review.review_rating);
                                        const stars = "★".repeat(rating) + "☆".repeat(5 - rating);
                                        const studentName = review.student_name || "SFSU Student";

                                        return (
                                            <article className="detail-review" key={review.review_id}>
                                                <div className="detail-review-heading">
                                                    <span className="detail-review-avatar" aria-hidden="true">{studentName.charAt(0).toUpperCase()}</span>
                                                    <strong>{studentName}</strong>
                                                </div>
                                                <div className="detail-review-stars" aria-label={`${rating} out of 5 stars`}>
                                                    {stars}
                                                </div>
                                                <p>{review.review_text || "No written review provided."}</p>
                                            </article>
                                        );
                                    })}
                                </div>
                            </>
                        )}
                    </section>
                )}
            </div>

        </main>
    );
}

export default ProfilePage;
