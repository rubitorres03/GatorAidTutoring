import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import MultiSelectDropdown from "../components/MultiSelectDropdown";
import { useCurrentAccountId } from "../services/useCurrentAccountId";
import {
    TUTOR_BIO_MAX,
    createTutorProfile,
    getMyTutorProfile,
    getTutorProfileFormOptions,
    validateTutorProfile,
} from "../services/profileService";
import "../stylesheet/CreateTutorProfilePage.css";

// Students apply to tutor here. Fields follow TUTOR_PROFILE plus its
// TUTOR_PROFILE_COURSE and TUTOR_PROFILE_TAG rows. A new profile
// starts Pending and becomes public once an administrator approves it.

// Adds the id if it's missing, removes it if it's there
function toggleId(list, id) {
    return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

function FieldError({ id, message }) {
    return message ? <p id={id} className="create-tutor-error">{message}</p> : null;
}

function WaveLegend({ text }) {
    return (
        <legend className="create-tutor-wave-title" aria-label={text}>
            <span aria-hidden="true">
                {Array.from(text).map((character, index) => (
                    <span
                        key={index}
                        className="wave-letter"
                        style={{ "--letter-index": index }}
                    >
                        {character}
                    </span>
                ))}
            </span>
        </legend>
    );
}

// actual outline path begins to the right of the legend and goes clockwise... testing without speeds
function TracedFieldset({ title, className, children }) {
    const ref = useRef(null);
    const [outline, setOutline] = useState(null);

    useLayoutEffect(() => {
        const fieldset = ref.current;
        const legend = fieldset?.querySelector("legend");
        if (!fieldset || !legend) return;
        const measure = () => {
            const b = fieldset.getBoundingClientRect();
            const l = legend.getBoundingClientRect();
            const w = b.width;
            const h = b.height;
            const r = Math.min(12, w / 4, h / 4);
            const start = Math.min(w - r, l.right - b.left + 4);
            const finish = Math.max(r, l.left - b.left - 4);
            setOutline({w, h, path: `M ${start} 0 H ${w-r} Q ${w} 0 ${w} ${r} V ${h-r} Q ${w} ${h} ${w-r} ${h} H ${r} Q 0 ${h} 0 ${h-r} V ${r} Q 0 0 ${r} 0 H ${finish}`});
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(fieldset);
        observer.observe(legend);
        return () => observer.disconnect();
    }, []);

    return (
        <fieldset ref={ref} className={`create-tutor-fieldset create-tutor-traced ${className}`}>
            <WaveLegend text={title} />
            {outline && <svg className="create-tutor-border-trace" viewBox={`0 0 ${outline.w} ${outline.h}`} preserveAspectRatio="none" aria-hidden="true">
                <path d={outline.path} pathLength="1" fill="none" stroke="var(--purple-3)" strokeWidth="1.5" />
            </svg>}
            {children}
        </fieldset>
    );
}

function TypedText({ text, className }) {
    return <span className={`tutor-typed ${className}`}>
        <span className="tutor-typed-visual" aria-hidden="true">{text}</span>
        <span className="tutor-visually-hidden">{text}</span>
    </span>;
}

function CreateTutorProfilePage() {
    // Demo mode (?demo=1): show the empty form even if this account already
    // has a tutor profile, and don't save anything. For presentations only.
    const [searchParams] = useSearchParams();
    const demoMode = searchParams.get("demo") === "1";
    const accountId = useCurrentAccountId();

    const [bio, setBio] = useState("");
    const [modality, setModality] = useState("");
    const [courseIds, setCourseIds] = useState([]);
    const [tagIds, setTagIds] = useState([]);

    const [options, setOptions] = useState(null);
    const [loadError, setLoadError] = useState(false);
    const [existingProfile, setExistingProfile] = useState(null);
    const [triedSubmit, setTriedSubmit] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState("");
    const [submitted, setSubmitted] = useState(false);

    // Load the course and tag choices, and check whether this account already has a profile
    useEffect(() => {
        if (accountId === null) {
            return undefined;
        }

        let active = true;

        Promise.all([getTutorProfileFormOptions(), getMyTutorProfile()])
            .then(([formOptions, profile]) => {
                if (active) {
                    setOptions(formOptions);
                    setExistingProfile(demoMode ? null : profile);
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
    }, [demoMode, accountId]);

    const profile = { tutor_profile_bio: bio, session_modality: modality, course_ids: courseIds, tag_ids: tagIds };
    // Errors show only after the first submit attempt, then update as the user fixes them
    const errors = triedSubmit ? validateTutorProfile(profile) : {};

    async function handleSubmit(event) {
        event.preventDefault();
        setTriedSubmit(true);
        setSubmitError("");

        if (Object.keys(validateTutorProfile(profile)).length > 0) {
            return;
        }

        setSubmitting(true);
        try {
            if (demoMode) {
                await new Promise((resolve) => setTimeout(resolve, 400));
            } else {
                await createTutorProfile(profile);
            }
            setSubmitted(true);
            window.scrollTo(0, 0);
        } catch (error) {
            setSubmitError(error.message || "Something went wrong. Please try again.");
        } finally {
            setSubmitting(false);
        }
    }

    // Only a logged-in student can apply, so a logged-out visitor is sent to log in
    if (accountId === null) {
        return <Navigate to="/login" replace />;
    }

    if (loadError) {
        return (
            <main className="create-tutor-page">
                <div className="create-tutor-container">
                    <p role="alert">We could not load the application form. Please refresh the page or log in again.</p>
                </div>
            </main>
        );
    }

    if (!options) {
        return (
            <main className="create-tutor-page">
                <div className="create-tutor-container">
                    <p role="status">Loading...</p>
                </div>
            </main>
        );
    }

    // Each account has at most one Tutor Profile
    if (submitted || existingProfile) {
        return (
            <main className="create-tutor-page">
                <div className="create-tutor-container">
                    <h1>{submitted ? "Application Submitted" : "You Already Have a Tutor Profile"}</h1>
                    <div className="create-tutor-status" role="status">
                        <span className="create-tutor-status-badge">
                            {submitted ? "Pending" : existingProfile.approval_status}
                        </span>
                        <p>
                            {submitted
                                ? "Your tutor profile was submitted and is waiting for an administrator to approve it. It becomes public once it's approved."
                                : "Each account can have one tutor profile. You can create tutoring listings from your tutor dashboard."}
                        </p>
                    </div>
                    <div className="create-tutor-actions">
                        <Link to="/dashboard" className="create-tutor-submit">Go to Dashboard</Link>
                        <Link to="/profile" className="create-tutor-back">Back to Profile</Link>
                    </div>
                </div>
            </main>
        );
    }

    return (
        <main className="create-tutor-page">
            <div className="create-tutor-container">
                <h1>Create Tutor Profile</h1>

                <p className="create-tutor-intro">
                    Tell us about your tutoring experience and how
                    you would prefer to help other SFSU students.
                </p>

                <form
                    className="create-tutor-form"
                    onSubmit={handleSubmit}
                    noValidate
                >
                    <TracedFieldset title="Tutor Information" className="tutor-info-section">

                        <label
                            htmlFor="tutor-bio"
                            className="create-tutor-label"
                        >
                            <TypedText text="Tutor Biography" className="tutor-bio-heading" />
                        </label>

                        <div className="tutor-bio-viewport">
                        <textarea
                            id="tutor-bio"
                            name="tutor_profile_bio"
                            className="create-tutor-textarea"
                            placeholder=" "
                            value={bio}
                            onChange={(event) => setBio(event.target.value)}
                            rows={5}
                            maxLength={TUTOR_BIO_MAX}
                            aria-invalid={Boolean(errors.bio)}
                            aria-describedby={
                                errors.bio
                                    ? "tutor-bio-count tutor-bio-public-notice tutor-bio-error"
                                    : "tutor-bio-count tutor-bio-public-notice"
                            }
                            required
                        />
                            <svg className="tutor-bio-border-trace" aria-hidden="true" preserveAspectRatio="none">
                                <rect x="1" y="1" width="99%" height="98%" rx="8" ry="8" pathLength="1" fill="none" stroke="var(--purple-3)" strokeWidth="1.5" />
                            </svg>
                            {!bio && <div className="tutor-placeholder-overlay" aria-hidden="true">
                                <TypedText text="Describe your tutoring experience and the subjects you can help with..." className="tutor-placeholder-type" />
                            </div>}
                        </div>
                        <span id="tutor-bio-count" className="create-tutor-hint">
                            {bio.length}/{TUTOR_BIO_MAX} characters
                        </span>
                        <p id="tutor-bio-public-notice" className="tutor-bio-public-notice">
                            <span aria-hidden="true">ⓘ </span>
                            Your tutor biography will be publicly visible once your
                            profile is approved and may be displayed on the GatorAid
                            homepage. Avoid including private information.
                        </p>

                        <FieldError id="tutor-bio-error" message={errors.bio} />
                    </TracedFieldset>

                    <TracedFieldset title="Preferred Session Modality" className="tutor-modality-section">

                        <div className="create-tutor-options">
                            {["Online", "In Person", "Both"].map((option) => (
                                <label
                                    key={option}
                                    className="create-tutor-option"
                                    style={{ "--option-index": ["Online", "In Person", "Both"].indexOf(option) }}
                                >
                                    <input
                                        type="radio"
                                        name="session_modality"
                                        value={option}
                                        checked={modality === option}
                                        onChange={(event) =>
                                            setModality(event.target.value)
                                        }
                                        required
                                    />
                                    <span className="create-tutor-option-text">{option}</span>
                                </label>
                            ))}
                        </div>
                        <FieldError message={errors.modality} />
                    </TracedFieldset>

                    {/* Students search by course, and a listing can only offer courses
                        from its tutor's profile, so the profile lists them here. */}
                    <TracedFieldset title="Courses & Tags" className="tutor-subjects-section">
                        <div className="create-tutor-field">
                            <span className="create-tutor-label" id="tutor-courses-label">Courses I can teach</span>
                            <span id="tutor-courses-hint" className="create-tutor-hint">
                                Choose the SFSU courses you can help with. If none fit, add a Subject tag such as Writing below.
                            </span>
                            <MultiSelectDropdown
                                labelId="tutor-courses-label"
                                placeholder="Choose courses"
                                describedBy={errors.courses ? "tutor-courses-hint tutor-courses-error" : "tutor-courses-hint"}
                                invalid={Boolean(errors.courses)}
                                items={options.courses.map((course) => ({
                                    id: course.course_id,
                                    label: `${course.code} – ${course.name}`,
                                }))}
                                selected={courseIds}
                                onToggle={(id) => setCourseIds((current) => toggleId(current, id))}
                            />
                            <FieldError id="tutor-courses-error" message={errors.courses} />
                        </div>

                        <div className="create-tutor-field">
                            <span className="create-tutor-label" id="tutor-tags-label">Tags</span>
                            <span id="tutor-tags-hint" className="create-tutor-hint">
                                Describe your expertise, teaching style, topics, and the accommodations you offer.
                            </span>
                            <MultiSelectDropdown
                                labelId="tutor-tags-label"
                                placeholder="Choose tags"
                                describedBy={errors.tags ? "tutor-tags-hint tutor-tags-error" : "tutor-tags-hint"}
                                invalid={Boolean(errors.tags)}
                                items={options.tags.map((tag) => ({ id: tag.tag_id, label: tag.name, group: tag.category }))}
                                selected={tagIds}
                                onToggle={(id) => setTagIds((current) => toggleId(current, id))}
                            />
                            <FieldError id="tutor-tags-error" message={errors.tags} />
                        </div>
                    </TracedFieldset>

                    {submitError && <p className="create-tutor-error" role="alert">{submitError}</p>}

                    <div className="create-tutor-actions">
                        <button
                            type="submit"
                            className="create-tutor-submit"
                            disabled={submitting}
                        >
                            {submitting ? "Submitting..." : "Submit Application"}
                        </button>

                        <Link
                            to="/profile"
                            className="create-tutor-back"
                        >
                            Back to Profile
                        </Link>
                    </div>
                </form>
            </div>
        </main>
    );
}

export default CreateTutorProfilePage;
