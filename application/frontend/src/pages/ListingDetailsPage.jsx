
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import MessagePage from "./MessagePage";
import "../stylesheet/ListingDetailsPage.css";

function ListingDetailsPage() {
  const { id } = useParams();
  const [listing, setListing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const days = { Monday: "M", Tuesday: "T", Wednesday: "W", Thursday: "TH", Friday: "F", Saturday: "ST", Sunday: "S"};

  let availableDays = [];
  if (listing && Array.isArray(listing.availability)) {
    availableDays = listing.availability;
  }

  function getDayClass(day) {
    if (availableDays.includes(day)) return "listing-day active";
    return "listing-day";
  }

  useEffect(() => {
    const controller = new AbortController();

    async function loadListing() {
      setLoading(true);
      setError("");
      setListing(null);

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

  return (
    <main className="listing-details-page">
      {loading && (
        <p className="listing-status" role="status">
          Loading listing details...
        </p>
      )}

      {!loading && error && (
        <p className="listing-status" role="alert">{error}</p>
      )}

      {!loading && !error && listing && (
        <>
          <div className="listing-details-header">
            <small>GATORAID | TUTOR LISTING</small>
            <h1>{listing.title}</h1>
            {listing.course && (
              <p>{listing.course} | {listing.courseName}</p>
            )}
          </div>

          <div className="listing-details-card">
            <Link className="listing-back-link" to="/listings">
              ← Back to search results
            </Link>

            <div className="listing-tutor-profile">
              <div className="listing-profile-picture">
                {listing.profilePicture && (
                  <img src={listing.profilePicture} alt="Tutor profile" />
                )}
                {!listing.profilePicture && (
                  <span>{(listing.tutorName || "Tutor").charAt(0)}</span>
                )}
              </div>
              <div className="listing-tutor-info">
                <h2>{listing.tutorName || "Tutor"}</h2>
                <p>{listing.department || "Department not specified"}</p>
                <p>San Francisco State University</p>
              </div>
              <Link
                className="listing-details-action listing-details-action-secondary"
                to={`/listings/${id}/rate`}>
                Rate Tutor
              </Link>
            </div>

            <div className="listing-information">
              <div className="listing-information-item">
                <span>Department</span>
                <strong>{listing.department || "Not specified"}</strong>
              </div>
              <div className="listing-information-item">
                <span>Modality</span>
                <strong>{listing.modality || listing.session_modality || "Not specified"}</strong>
              </div>
            </div>

            <div className="listing-availability">
              <h2>Available Days</h2>
              <div className="listing-days">
                {Object.keys(days).map((day) => (
                  <span key={day} className={getDayClass(day)} title={day}>
                    {days[day]}
                  </span>
                ))}
              </div>
              {availableDays.length > 0 && (
                <p>{availableDays.join(", ")}</p>
              )}
              {availableDays.length === 0 && (
                <p>Availability not specified.</p>
              )}
            </div>

            <div className="listing-details-content">
              <div className="listing-about">
                <h2>About this tutoring listing</h2>
                <p className="listing-description">
                  {listing.description || "No description provided."}
                </p>
              </div>
              <div className="listing-messaging">
                <MessagePage key={id} mode="student" embedded={true} listingMode={true} tutorId={listing.tutorId} tutorName={listing.tutorName}/>
              </div>
            </div>
          </div>
        </>
      )}
    </main>
  );
}

export default ListingDetailsPage;
