import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import MessagePage from "./MessagePage";
import "../stylesheet/TutorProfilePage.css";

function TutorProfilePage() {
  const { id } = useParams();
  const [tutor, setTutor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    setLoading(true);
    setError("");
    setTutor(null);

    fetch(`/api/tutors/${encodeURIComponent(id)}`, {
      signal: controller.signal
    })
      .then((response) => {
        if (response.status === 404) {
          throw new Error("Tutor not found.");
        }

        if (!response.ok) {
          throw new Error("Unable to load tutor profile.");
        }

        return response.json();
      })
      .then((data) => {
        if (!controller.signal.aborted) {
          setTutor(data);
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err.message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [id]);

  if (loading) {
    return (
      <div className="loading-container" role="status">
        <div className="loading-spinner"></div>
        <p>Loading...</p>
      </div>
    );
  }

  if (error || !tutor) {
    return (
      <main className="tutor-profile-page">
        <div className="tutor-profile-container">
          <p role="alert">{error || "Tutor not found."}</p>
          <Link className="tutor-profile-back" to="/listings">
            ← Back to search results
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="tutor-profile-page">
      <div className="tutor-profile-header">
        <small>GATORAID | TUTOR PROFILE</small>
        <h1>{tutor.name}</h1>
        <p>{tutor.major}</p>
      </div>

      <div className="tutor-profile-container">
        <Link className="tutor-profile-back" to="/listings">
          ← Back to search results
        </Link>

        <div className="tutor-profile-identity">
          <div className="tutor-profile-picture">
            {tutor.profile_picture_url && (
              <img src={tutor.profile_picture_url} alt="Tutor profile"/>
            )}

            {!tutor.profile_picture_url && (
              <span>{(tutor.name || "Tutor").charAt(0).toUpperCase()}</span>
            )}
          </div>

          <div>
            <h2>{tutor.name}</h2>
            <p>{tutor.major}</p>
            <p>San Francisco State University</p>
          </div>
        </div>

        <div className="tutor-profile-information">
          <div>
            <span>Major</span>
            <strong>{tutor.major || "Not specified"}</strong>
          </div>

          <div>
            <span>Session Modality</span>
            <strong>{tutor.session_modality || "Not specified"}</strong>
          </div>
        </div>

        <div className="tutor-profile-specialties">
          <section className="tutor-profile-courses">
            <h2>Courses Offered</h2>

            <ul>
              {tutor.courses.map((course) => (
                <li key={course.course_id}>
                  <div>
                    <small>{course.code.split(" ")[0]}</small>
                    <strong>{course.code.split(" ").slice(1).join(" ")}</strong>
                  </div>

                  <span>{course.name}</span>
                </li>
              ))}
            </ul>

            {tutor.courses.length === 0 && (
              <p>No courses specified.</p>
            )}
          </section>

          <section className="tutor-profile-tags">
            <h2>Tutor Tags</h2>

            <div className="tutor-tag-list">
              {tutor.tags.map((tag) => (
                <span key={tag.tag_id}>{tag.name}</span>
              ))}
            </div>

            {tutor.tags.length === 0 && (
              <p>No tags specified.</p>
            )}
          </section>
        </div>

        <div className="tutor-profile-content">
          <section>
            <h2>About this tutor</h2>

            <p className="tutor-profile-bio">
              {tutor.tutor_profile_bio || "No biography provided."}
            </p>
          </section>

          <div className="tutor-profile-messaging">
            <MessagePage
              key={id}
              mode="student"
              embedded={true}
              listingMode={true}
              tutorId={tutor.account_id}
              tutorName={tutor.name}
            />
          </div>
        </div>
      </div>
    </main>
  );
}

export default TutorProfilePage;
