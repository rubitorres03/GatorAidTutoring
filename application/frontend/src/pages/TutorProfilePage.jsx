import Loading from "../components/Loading";
import { useEffect, useState, useRef } from "react";
import { Link, useParams } from "react-router-dom";
import MessagePage from "./MessagePage";
import { getTutorReviews } from "../services/reviewService";
import { DetailHeader, ProfileIdentity, DetailInformation, DetailDescription, CourseList, TagList, splitTags } from "../components/ProfileListingParts";

import { formatDate, formatTime, getToday, toMinutes } from "../utils/formatDateTime";
import { addDays, expandOccurrences } from "../utils/listingAvailability";

function normalizeDate(date) {
  if (!date) {
    return "";
  }
  const parts = date.split("/");
  if (parts.length === 3) {
    return `${parts[2]}-${parts[0]}-${parts[1]}`;
  }
  return date.slice(0, 10);
}

function TutorProfilePage() {
  const { id } = useParams();
  const [tutor, setTutor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [blockedDates, setBlockedDates] = useState(undefined);

  const reviewScrollRef = useRef(null);
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsError, setReviewsError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    setLoading(true);
    setError("");
    setTutor(null);
    setBlockedDates(undefined);

    fetch("/api/listings/blocked-dates", { signal: controller.signal })
      .then((response) => {
        if (!response.ok) {
          throw new Error("Unable to load blocked dates.");
        }
        return response.json();
      })
      .then((data) => {
        if (!controller.signal.aborted) {
          if (Array.isArray(data)) {
            setBlockedDates(data.map((row) => row.blocked_date));
          } else {
            setBlockedDates(null);
          }
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setBlockedDates(null);
        }
      });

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

  const upcomingAvailability = [];
  if (Array.isArray(tutor.availability) && blockedDates !== undefined) {
    const today = getToday();
    const lastDate = addDays(today, 13);
    const now = new Date();
    const minutes = now.getHours() * 60 + now.getMinutes();
    const blocked = new Set(blockedDates || []);

    for (const row of tutor.availability) {
      const slot = { startDate: normalizeDate(row.start_date), endDate: normalizeDate(row.end_date), recurrence: row.recurrence };
      for (const date of expandOccurrences(slot, today, lastDate, blocked)) {
        if (date <= lastDate && (date !== today || toMinutes(row.end_time) > minutes)) {
          upcomingAvailability.push({ date, start: row.start_time, end: row.end_time, id: row.availability_id });
        }
      }
    }
    upcomingAvailability.sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start));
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

        <section className="detail-card" aria-busy={blockedDates === undefined}>
          <h2>General Availability (next 14 days)</h2>
          {!Array.isArray(tutor.availability) && <p className="detail-empty">Availability information unavailable.</p>}
          {Array.isArray(tutor.availability) && blockedDates === undefined && <Loading small />}
          {Array.isArray(tutor.availability) && blockedDates !== undefined && upcomingAvailability.length === 0 && <p className="detail-empty">No upcoming general availability.</p>}
          {upcomingAvailability.length > 0 && (
            <ul className="detail-tags">
              {upcomingAvailability.map((slot) => (
                <li key={`${slot.id}-${slot.date}`}>
                  <strong>{formatDate(slot.date, { weekday: "short", month: "short", day: "numeric" })}</strong> | {formatTime(slot.start)} – {formatTime(slot.end)}
                </li>
              ))}
            </ul>
          )}
          {Array.isArray(tutor.availability)}
        </section>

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
