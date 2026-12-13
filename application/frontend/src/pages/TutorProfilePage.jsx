import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import MessagePage from "./MessagePage";
import { DetailHeader, ProfileIdentity, DetailInformation, DetailDescription, CourseList, TagList, splitTags } from "../components/ProfileListingParts";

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
      <div className="detail-status" role="status">
        
        <p>Loading...</p>
      </div>
    );
  }

  if (error || !tutor) {
    return (
      <main className="detail-page">
        <div className="detail-container">
          <p role="alert">{error || "Tutor not found."}</p>
          <Link className="detail-back" to="/listings">
            ← Back to search results
          </Link>
        </div>
      </main>
    );
  }

  const [tags, accommodations] = splitTags(tutor.tags);
  return (
    <main className="detail-page">
      <DetailHeader title="Tutor Profile" subtitle="Meet your fellow GatorAid tutor!" />

      <div className="detail-container">
        <Link className="detail-back" to="/listings">← Back to search results</Link>

        <section className="detail-card detail-combined">
          <ProfileIdentity name={tutor.name} major={"Major: " + tutor.major} picture={tutor.profile_picture_url} />
          <div className="detail-body">
            <DetailInformation items={[["Major", tutor.major], ["Session Modality", tutor.session_modality]]} />
            <DetailDescription title="About This Tutor" description={tutor.tutor_profile_bio} />
          </div>
        </section>

        <div className="detail-grid">
          <CourseList title="Courses Offered" courses={tutor.courses} />
          <section className="detail-card"><TagList title="Tutor Tags" tags={tags} /><TagList title="Accommodations Offered" tags={accommodations} /></section>
        </div>

        <section className="detail-card detail-messaging">
          <MessagePage key={id} mode="student" embedded={true} listingMode={true} tutorId={tutor.account_id} tutorName={tutor.name} />
        </section>

      </div>
    </main>
  );
}
export default TutorProfilePage;
