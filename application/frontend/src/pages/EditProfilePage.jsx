import { useState } from "react";
import { Link } from "react-router-dom";
import "../stylesheet/EditProfilePage.css";

function EditProfilePage() {
  const [activeView, setActiveView] = useState("student");

  const [name, setName] = useState("");
  const [major, setMajor] = useState("");
  const [bio, setBio] = useState("");
  const [tutorBio, setTutorBio] = useState("");
  const [modality, setModality] = useState("");

  // just previews the data in browser console for now
  function handleSubmit(event) {
    event.preventDefault();
    if(activeView === "student") {
      console.log({name, major, account_bio: bio});
    } else {
      console.log({name, tutor_profile_bio: tutorBio, session_modality: modality});
    }
  }

  return (
    <main className="edit-profile-page">
      <div className="edit-profile-container">
        <h1>Edit Profile</h1>

        <p className="edit-profile-intro">
            Update your GatorAid profile information.
        </p>

        <div className="edit-profile-toggle">
          <button
            type="button"
            className={activeView === "student" ? "active" : ""}
            onClick={() => setActiveView("student")}
            aria-pressed={activeView === "student"}>
            Student Profile
          </button>

          <button
            type="button"
            className={activeView === "tutor" ? "active" : ""}
            onClick={() => setActiveView("tutor")}
            aria-pressed={activeView === "tutor"}>
            Tutor Profile
          </button>
        </div>

        <form className="edit-profile-form" onSubmit={handleSubmit}>
          <fieldset className="edit-profile-fieldset">
            <legend>Account Information</legend>

            <label htmlFor="name">Full Name</label>
            <input
              id="name"
              name="name"
              type="text"
              placeholder="John Smith"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />

            <label htmlFor="email">SFSU Email</label>
            <input
              id="email"
              name="email"
              type="email"
              placeholder="student@sfsu.edu"
              disabled
            />
          </fieldset>

          {activeView === "student" && (
            <fieldset className="edit-profile-fieldset">
              <legend>Student Information</legend>

              <label htmlFor="major">Major</label>
              <input
                id="major"
                name="major"
                type="text"
                placeholder="Computer Science"
                value={major}
                onChange={(event) => setMajor(event.target.value)}
              />

              <label htmlFor="student-bio">About Me</label>
              <textarea
                id="student-bio"
                name="student-bio"
                rows="6"
                placeholder="Say something about yourself!"
                value={bio}
                onChange={(event) => setBio(event.target.value)}
              />
            </fieldset>
          )}

          {activeView === "tutor" && (
            <fieldset className="edit-profile-fieldset">
              <legend>Tutor Information</legend>

              <label htmlFor="tutor-bio">Tutor Biography</label>
              <textarea
                  id="tutor-bio"
                  name="tutor-bio"
                  rows="6"
                  placeholder="Describe your tutoring experience and subjects. How can you help?"
                  value={tutorBio}
                  onChange={(event) => setTutorBio(event.target.value)}
                  aria-describedby="edit-tutor-bio-public-notice"
              />

              <p
                  id="edit-tutor-bio-public-notice"
                  className="tutor-bio-public-notice"
              >
                <span aria-hidden="true">ⓘ </span>
                Your tutor biography will be publicly visible once your
                profile is approved and may be displayed on the GatorAid
                homepage. Avoid including private information.
              </p>

              <label>Preferred Session Modality</label>
                <div className="edit-profile-options">
                  {["Online", "In Person", "Both"].map((option) => (
                    <label key={option} className="edit-profile-option">
                      <input
                        type="radio"
                        name="modality"
                        value={option}
                        checked={modality === option}
                        onChange={(event) => setModality(event.target.value)}
                        required
                      />
                      {option}
                    </label>
                  ))}
                </div>
            </fieldset>
          )}

          <div className="edit-profile-actions">
            <button type="submit" className="edit-profile-submit">
              Save Changes
            </button>

            <Link to="/profile" className="edit-profile-cancel">
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </main>
  );
}

export default EditProfilePage;