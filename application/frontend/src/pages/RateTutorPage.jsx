import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import "../stylesheet/ProfileActions.css";

function RateTutorPage() {
  const { id } = useParams();

  const [rating, setRating] = useState(0);
  const [review, setReview] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(event) {
    event.preventDefault();

    if (rating === 0) {
      return;
    }

    setSubmitted(true);
  }

  return (
    <main className="profile-action-page">
      <section className="profile-action-panel">
        <h1>Rate Tutor</h1>

        <p className="rating-subtitle">
          Your feedback helps students choose the right tutor.
        </p>

        <form className="profile-action-form" onSubmit={handleSubmit}>
          <label className="rating-label">
            How would you rate this tutor?
          </label>

          <div
            className="rating-stars"
            role="radiogroup"
            aria-label="Tutor rating"
          >
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                className={star <= rating ? "star selected" : "star"}
                onClick={() => {
                  setRating(star);
                  setSubmitted(false);
                }}
                aria-label={`${star} out of 5 stars`}
                aria-pressed={star === rating}
              >
                ★
              </button>
            ))}
          </div>

          <p className="rating-value">
            {rating === 0 ? "Select a rating" : `${rating}/5 stars`}
          </p>

          <label className="rating-label" htmlFor="review">
            Written Review
          </label>

          <textarea
            id="review"
            value={review}
            onChange={(event) => setReview(event.target.value)}
            placeholder="Share your experience with this tutor..."
            rows="5"
          />

          {submitted && (
            <p className="rating-success">
              Thank you. Your {rating}/5-star rating has been recorded.
            </p>
          )}

          <div className="profile-action-buttons">
            <button
              type="submit"
              className="profile-action-primary"
              disabled={rating === 0}
            >
              Submit Rating
            </button>

            <Link
              className="profile-action-secondary"
              to={`/listings/${id}`}
            >
              Back to Tutor Listing
            </Link>
          </div>
        </form>
      </section>
    </main>
  );
}

export default RateTutorPage;