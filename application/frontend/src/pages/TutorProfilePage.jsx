import Loading from "../components/Loading";
import { useEffect, useState, useRef } from "react";
import { Link, useParams } from "react-router-dom";
import MessagePage from "./MessagePage";
import { getTutorReviews } from "../services/reviewService";
import { DetailHeader, ProfileIdentity, DetailInformation, DetailDescription, CourseList, TagList, splitTags } from "../components/ProfileListingParts";

function TutorProfilePage() {
  const { id } = useParams();
  const [tutor, setTutor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const reviewScrollRef = useRef(null);
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsError, setReviewsError] = useState("");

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

  useEffect(() => {
    let active = true;

    async function loadReviews() {
      setReviews([]);
      setReviewsLoading(true);
      setReviewsError("");

      try {
        const data = await getTutorReviews(id);

        if (active) {
          setReviews(data);
        }
      } catch (err) {
        if (active) {
          setReviewsError(err.message);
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
  }, [id]);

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

  if (loading) {
    return (
      <div className="detail-status">
        
        <Loading />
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

  let averageRating = 0;

  if (reviews.length > 0) {
    let totalRating = 0;

    for (const review of reviews) {
      totalRating += Number(review.review_rating);
    }

    averageRating = totalRating / reviews.length;
  }

  const [tags, accommodations] = splitTags(tutor.tags);
  return (
    <main className="detail-page">
      <DetailHeader
      eyebrow="GATORAID · PEER TUTORING"
      title="Tutor Profile"
      subtitle="Explore tutor expertise, courses offered, and student reviews."
    />

      <div className="detail-container">
        <Link className="detail-back" to="/listings">← Back to search results</Link>

        <section className="detail-card detail-combined detail-profile-header">
          <ProfileIdentity
            name={tutor.name}
            picture={tutor.profile_picture_url}
            headerDetails={<DetailInformation items={[["Major", tutor.major], ["Session Modality", tutor.session_modality]]} />}
          />
          <div className="detail-body">
            <DetailDescription title="About This Tutor" description={tutor.tutor_profile_bio} />
          </div>
        </section>

        <div className="detail-grid detail-profile-grid">
          <CourseList title="Courses Offered" courses={tutor.courses} />
          <section className="detail-card"><TagList title="Tutor Tags" tags={tags} /><TagList title="Accommodations Offered" tags={accommodations} /></section>
        </div>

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

        <section className="detail-card detail-messaging">
          <MessagePage key={id} mode="student" embedded={true} listingMode={true} tutorId={tutor.account_id} tutorName={tutor.name} />
        </section>

      </div>
    </main>
  );
}
export default TutorProfilePage;
