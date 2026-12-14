
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import MessagePage from "./MessagePage";
import { DetailHeader, ProfileIdentity, DetailInformation, DetailDescription, CourseList, TagList } from "../components/ProfileListingParts";


function ListingDetailsPage() {
  const { id } = useParams();
  const [listing, setListing] = useState(null);
  const [tutor, setTutor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const days = { Monday: "M", Tuesday: "T", Wednesday: "W", Thursday: "TH", Friday: "F", Saturday: "ST", Sunday: "S"};

  let availableDays = [];
  if (listing && Array.isArray(listing.available_days)) {
    availableDays = listing.available_days;
  }

  function getDayClass(day) {
    if (availableDays.includes(day)) return "detail-day active";
    return "detail-day";
  }

  function getDayLabel(day) {
    if (availableDays.includes(day)) return `${day}: available`;
    return `${day}: not specified`;
  }

  let availabilityText = "Availability not specified.";
  if (availableDays.length > 0) availabilityText = availableDays.join(", ");

  let courses = [];
  if (listing && listing.course) {
    courses = [{ code: listing.course, name: listing.courseName }];
  }

  useEffect(() => {
    const controller = new AbortController();

    async function loadListing() {
      setLoading(true);
      setError("");
      setListing(null);
      setTutor(null);

      try {
        const response = await fetch(
            `/api/listings/${encodeURIComponent(id)}`,
            { signal: controller.signal }
        );

        if (response.status === 404) {
          throw new Error("This listing could not be found.");
        }

        if (!response.ok) {
          throw new Error("Unable to load listing details.");
        }

        const data = await response.json();

        if (!controller.signal.aborted) {
          setListing(data);
        }

        if (data.tutorId && !controller.signal.aborted) {
          try {
            const tutorResponse = await fetch(
              `/api/tutors/${encodeURIComponent(data.tutorId)}`,
              { signal: controller.signal }
            );

            if (tutorResponse.ok) {
              const tutorData = await tutorResponse.json();
              if (!controller.signal.aborted) {
                setTutor(tutorData);
              }
            }
          } catch (tutorError) {
            // The listing remains available if its tutor details cannot load.
          }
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

    loadListing();

    return () => controller.abort();
  }, [id]);

  let tutorMajor = "Not specified";
  let tutorPicture = null;
  let sessionLength = "Not specified";

  if (tutor) {
    tutorMajor = tutor.major || "Not specified";
    tutorPicture = tutor.profile_picture_url;
  }

  if (listing && listing.sessionLength) {
    sessionLength = `${listing.sessionLength} minutes`;
  }

  return (
    <main className="detail-page">
      <DetailHeader title="Tutor Listing" subtitle="Find the academic support you need!" />
      <div className="detail-container">
        <Link className="detail-back" to="/listings">← Back to search results</Link>
        {loading && <p className="detail-status" role="status">Loading listing details...</p>}
        {!loading && error && <p className="detail-status" role="alert">{error}</p>}
        {!loading && !error && listing && (
          <>
            <section className="detail-card detail-combined detail-profile-header">
              <ProfileIdentity
                title={listing.title}
                name={listing.tutorName}
                picture={tutorPicture}
                headerDetails={<DetailInformation items={[["Major", tutorMajor], ["Session Length", sessionLength], ["Session Modality", listing.sessionModality || listing.modality]]} />}
              >
                {listing.tutorId && (
                  <Link className="detail-button" to={`/tutors/${listing.tutorId}`}>
                    View Tutor Profile
                  </Link>
                )}
              </ProfileIdentity>
              <div className="detail-body">
                <DetailDescription title="About This Listing" description={listing.description} />
              </div>
            </section>
            <section className="detail-card">
              <h2>Available Days</h2>
              <div className="detail-days">{Object.keys(days).map((day) => <span key={day} className={getDayClass(day)} title={day} aria-label={getDayLabel(day)}>{days[day]}</span>)}</div>
              <p className="detail-empty">{availabilityText}</p>
            </section>
            <div className="detail-grid">
              <CourseList title="Course" courses={courses} />
              <section className="detail-card"><TagList title="Listing Tags" tags={listing.tags} /></section>
            </div>
            <section className="detail-card detail-messaging">
              <MessagePage key={id} mode="student" embedded={true} listingMode={true} listingId={id} listingTitle={listing.title} tutorId={listing.tutorId} tutorName={listing.tutorName}/>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
export default ListingDetailsPage;
