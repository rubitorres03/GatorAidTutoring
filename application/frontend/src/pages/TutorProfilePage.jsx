import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import MessagePage from "./MessagePage";
import "../stylesheet/TutorProfilePage.css";

// A tutor's public tutor profile, open to everyone. The ID in the URL is the
// tutor's account ID.
function TutorProfilePage() {
  const { id } = useParams();
  const [tutor, setTutor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showMessage, setShowMessage] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadTutor() {
      setLoading(true);
      setError("");
      setTutor(null);
      setShowMessage(false);

      try {
        const response = await fetch(
          `/api/tutors/${encodeURIComponent(id)}`,
          { signal: controller.signal }
        );

        if (response.status === 404) {
          throw new Error("Tutor Not Found");
        }

        if (!response.ok) {
          throw new Error("Unable to load this tutor profile.");
        }

        const data = await response.json();

        if (!controller.signal.aborted) {
          setTutor(data);
        }
      } catch (err) {
        if (!controller.signal.aborted && err.name !== "AbortError") {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadTutor();

    return () => controller.abort();
  }, [id]);

  if (loading) {
    return (
      <main className="tutor-profile-page">
        <p className="tutor-profile-status" role="status">Loading tutor profile...</p>
      </main>
    );
  }

  if (error || !tutor) {
    return (
      <main className="tutor-profile-page">
        <div className="tutor-profile-container">
          <h1>{error || "Tutor Not Found"}</h1>
          <Link to="/listings">Back to Explore</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="tutor-profile-page">
      <div className="tutor-profile-container">
        <div className="tutor-profile-header">
          <div className="tutor-profile-picture">
            {tutor.profile_picture_url && (
              <img src={tutor.profile_picture_url} alt={`${tutor.name}'s profile`} />
            )}
            {!tutor.profile_picture_url && (
              <span>{(tutor.name || "Tutor").charAt(0)}</span>
            )}
          </div>

          <div>
            <h1>{tutor.name}</h1>
            {tutor.major && <p>{tutor.major}</p>}
          </div>
        </div>

        <section>
          <h2>About This Tutor</h2>
          <p>{tutor.tutor_profile_bio}</p>
        </section>

        <section>
          <h2>Tutor Information</h2>
          <p>Session Modality: {tutor.session_modality || "Not specified"}</p>
        </section>

        <div className="tutor-profile-actions">
          <button type="button" onClick={() => setShowMessage((open) => !open)} aria-expanded={showMessage}>
            {showMessage ? "Hide Message" : "Message Tutor"}
          </button>

          <Link to="/listings">
            Back to Explore
          </Link>
        </div>

        {/* The message form, with this tutor already picked as the recipient */}
        {showMessage && (
          <section className="tutor-profile-messaging">
            <MessagePage key={id} mode="student" embedded={true} listingMode={true}
              tutorId={tutor.account_id} tutorName={tutor.name} />
          </section>
        )}
      </div>
    </main>
  );
}

export default TutorProfilePage;
