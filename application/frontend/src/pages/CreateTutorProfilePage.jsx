import { useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import "../stylesheet/CreateTutorProfilePage.css";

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
    const [bio, setBio] = useState("");
    const [modality, setModality] = useState("");

    function handleSubmit(event) {
        event.preventDefault();

        // preview only until tutor profile api integration avail...
        console.log({
            tutor_profile_bio: bio,
            session_modality: modality
        });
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
                            maxLength={500}
                            required
                        />
                            <svg className="tutor-bio-border-trace" aria-hidden="true" preserveAspectRatio="none">
                                <rect x="1" y="1" width="99%" height="98%" rx="8" ry="8" pathLength="1" fill="none" stroke="var(--purple-3)" strokeWidth="1.5" />
                            </svg>
                            {!bio && <div className="tutor-placeholder-overlay" aria-hidden="true">
                                <TypedText text="Describe your tutoring experience and the subjects you can help with..." className="tutor-placeholder-type" />
                            </div>}
                        </div>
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
                    </TracedFieldset>

                    <div className="create-tutor-actions">
                        <button
                            type="submit"
                            className="create-tutor-submit"
                        >
                            Preview Application Data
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
