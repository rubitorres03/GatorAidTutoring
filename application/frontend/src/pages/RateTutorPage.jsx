import Loading from "../components/Loading";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getMyStudentAppointment } from "../services/appointmentService";
import { REVIEW_TEXT_MAX, reviewProblem, submitReview } from "../services/reviewService";
//import { formatShortDate } from "../utils/formatDateTime";
import "../stylesheet/ProfileActions.css";

// A student rates a tutor once per completed session, reached from
// "Rate Tutor" on the student dashboard. New reviews start Pending until an
// administrator approves them.
function RateTutorPage() {
  const { appointmentId } = useParams();

  const [appointment, setAppointment] = useState(undefined); // undefined = loading
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [review, setReview] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;

    setAppointment(undefined);
    setLoadError("");
    setSubmitted(false);
    setSubmitError("");
    setRating(0);
    setHoverRating(0);
    setReview("");

    getMyStudentAppointment(Number(appointmentId)).then((result) => {
      if (active) {
        setAppointment(result);
      }
    })
    .catch((error) => {
      if (active) {
        setLoadError(error.message);
        setAppointment(null);
      }
    });

    return () => {
      active = false;
    };
  }, [appointmentId]);


  async function handleSubmit(event) {
    event.preventDefault();

    if (rating === 0) {
      return;
    }

    setSubmitting(true);
    setSubmitError("");

    try {
      await submitReview(appointment.appointment_id, rating, review);
      setSubmitted(true);
    } catch (error) {
      setSubmitError(error.message || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loadError) {
    return (
      <main className="profile-action-page">
        <section className="profile-action-panel">
          <h1>Rate Tutor</h1>
          <p role="alert">We could not load this session. Please refresh the page or log in again.</p>
          <div className="profile-action-buttons">
            <Link className="profile-action-secondary" to="/dashboard">
              Back to Dashboard
            </Link>
          </div>
        </section>
      </main>
    );
  }

  if (appointment === undefined) {
    return (
      <main className="profile-action-page">
        <section className="profile-action-panel">
          <Loading />
        </section>
      </main>
    );
  }

  // Not this student's session, not completed yet, or already reviewed.
  // (After a successful submit the form stays, showing the thank-you note.)
  const problem = submitted ? "" : loadError || reviewProblem(appointment);

  if (problem) {
    return (
      <main className="profile-action-page">
        <section className="profile-action-panel">
          <h1>Rate Tutor</h1>
          <p>{problem}</p>
          <div className="profile-action-buttons">
            <Link className="profile-action-secondary" to="/dashboard">
              Back to Dashboard
            </Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="profile-action-page">
      <section className="profile-action-panel">
        <h1>Rate {appointment.tutor_name}</h1>

        <p className="rating-subtitle">
          {appointment.listing_title || "Direct session"} · {new Date(appointment.appointment_date).toLocaleDateString("en-US",
          {month: "short", day: "numeric", timeZone: "America/Los_Angeles"})}.
          Your feedback helps students choose the right tutor.
        </p>

        <form className="profile-action-form" onSubmit={handleSubmit}>
          <label className="rating-label">
            How would you rate this tutor?
          </label>

          <div
            className="rating-stars"
            onMouseLeave={() => setHoverRating(0)}
            role="radiogroup"
            aria-label="Tutor rating"
          >
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                className={star <= (hoverRating || rating) ? "star selected" : "star"}
                onMouseEnter={() => !submitted && !submitting && setHoverRating(star)}
                onClick={() => {
                  setRating(star);
                  setHoverRating(0);
                }}
                aria-label={`${star} out of 5 stars`}
                aria-pressed={star === rating}
                disabled={submitted}
              >
                ★
              </button>
            ))}
          </div>

          <p className="rating-value">
            {(hoverRating || rating) === 0 ? "Select a rating" : `${hoverRating || rating}/5 stars`}
          </p>

          <label className="rating-label" htmlFor="review">
            Written Review (optional)
          </label>

          <textarea
            id="review"
            value={review}
            onChange={(event) => setReview(event.target.value)}
            placeholder="Share your experience with this tutor..."
            rows="5"
            maxLength={REVIEW_TEXT_MAX}
            disabled={submitted}
          />

          {submitError && <p className="rating-error" role="alert">{submitError}</p>}

          {submitted && (
            <p className="rating-success" role="status">
              Thanks! Your {rating}/5-star review was submitted and is pending approval.
            </p>
          )}

          <div className="profile-action-buttons">
            <button
              type="submit"
              className="profile-action-primary"
              disabled={rating === 0 || submitting || submitted}
            >
              {submitting ? "Submitting..." : "Submit Rating"}
            </button>

            <Link
              className="profile-action-secondary"
              to="/dashboard"
            >
              Back to Dashboard
            </Link>
          </div>
        </form>
      </section>
    </main>
  );
}

export default RateTutorPage;
