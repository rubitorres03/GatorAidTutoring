import { useState } from "react";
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
                        style={{ animationDelay: `${index * 42}ms` }}
                    >
                        {character}
                    </span>
                ))}
            </span>
        </legend>
    );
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
                    <fieldset className="create-tutor-fieldset">
                        <WaveLegend text="Tutor Information" />

                        <label
                            htmlFor="tutor-bio"
                            className="create-tutor-label"
                        >
                            Tutor Biography
                        </label>

                        <textarea
                            id="tutor-bio"
                            name="tutor_profile_bio"
                            className="create-tutor-textarea"
                            placeholder="Describe your tutoring experience and the subjects you can help with..."
                            value={bio}
                            onChange={(event) => setBio(event.target.value)}
                            rows={5}
                            maxLength={500}
                            required
                        />
                    </fieldset>

                    <fieldset className="create-tutor-fieldset">
                        <WaveLegend text="Preferred Session Modality" />

                        <div className="create-tutor-options">
                            {["Online", "In Person", "Both"].map((option) => (
                                <label
                                    key={option}
                                    className="create-tutor-option"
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
                                    {option}
                                </label>
                            ))}
                        </div>
                    </fieldset>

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
