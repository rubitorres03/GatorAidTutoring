import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { getListingFormOptions, createListing } from "../services/listingService";
import { validateListing, TITLE_MAX, DESCRIPTION_MAX } from "../utils/validateListing";
import "../stylesheet/CreateListingPage.css";

// Tutors submit a Tutor Listing here (FR 16). Fields follow TUTOR_LISTING in
// M2 Section 5.1.7. New listings start Pending until a moderator approves them.
// NOTE: submitting uses mock data for now. See services/listingService.js.

// Today's date as "YYYY-MM-DD" (the same format <input type="date"> uses)
function getToday() {
  return new Date().toLocaleDateString("en-CA");
}

function emptyTimeSlot() {
  return { date: "", start: "", end: "" };
}

const emptyForm = {
  title: "",
  description: "",
  coverType: "course", // "course" or "topic"
  courseId: "",
  topicId: "",
  tagIds: [],
  sessionLength: "60",
  modality: "",
  times: [emptyTimeSlot()],
};

// Turns the form into the data the backend expects (M2 column names)
function buildListing(form) {
  const tagIds = form.coverType === "topic" ? [Number(form.topicId), ...form.tagIds] : form.tagIds;

  return {
    title: form.title.trim(),
    description: form.description.trim(),
    course_id: form.coverType === "course" ? Number(form.courseId) : null,
    session_length: Number(form.sessionLength),
    session_modality: form.modality,
    tag_ids: tagIds,
    availability: [...form.times]
      .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))
      .map((slot) => ({ available_date: slot.date, start_time: slot.start, end_time: slot.end })),
  };
}

function CreateListingPage() {
  const [options, setOptions] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [triedSubmit, setTriedSubmit] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitted, setSubmitted] = useState(null);

  const errorSummaryRef = useRef(null);
  const today = getToday();

  // Load the courses, topics, and tags for the form
  useEffect(() => {
    getListingFormOptions().then(setOptions);
  }, []);

  if (!options) {
    return (
      <main className="create-listing-page">
        <p>Loading...</p>
      </main>
    );
  }

  const { tutor } = options;

  // Only courses on the tutor's profile can be offered (M2 §2.2.3)
  const courseOptions = options.courses.filter((course) => tutor.course_ids.includes(course.course_id));

  // The listing's modality has to fit the tutor profile's
  const modalityOptions = tutor.session_modality === "Both" ? options.modalities : [tutor.session_modality];

  // Update one or more fields. After the first submit attempt, re-check
  // as the user types so each error disappears once it's fixed.
  function updateForm(changes) {
    const nextForm = { ...form, ...changes };
    setForm(nextForm);

    if (triedSubmit) {
      setErrors(validateListing(nextForm, tutor, today));
    }
  }

  function updateTimeSlot(index, field, value) {
    updateForm({
      times: form.times.map((slot, i) => (i === index ? { ...slot, [field]: value } : slot)),
    });
  }

  function toggleTag(tagId) {
    updateForm({
      tagIds: form.tagIds.includes(tagId)
        ? form.tagIds.filter((id) => id !== tagId)
        : [...form.tagIds, tagId],
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setTriedSubmit(true);
    setSubmitError("");

    const nextErrors = validateListing(form, tutor, today);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      // Move focus to the error box so keyboard and screen reader users notice it
      setTimeout(() => errorSummaryRef.current?.focus(), 0);
      return;
    }

    setSubmitting(true);

    try {
      const saved = await createListing(buildListing(form));
      setSubmitted(saved);
      window.scrollTo(0, 0);
    } catch (error) {
      setSubmitError(error.message || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function startOver() {
    setForm(emptyForm);
    setErrors({});
    setTriedSubmit(false);
    setSubmitted(null);
  }

  if (submitted) {
    return (
      <main className="create-listing-page">
        <div className="create-listing-container">
          <Confirmation listing={submitted} options={options} onStartOver={startOver} />
        </div>
      </main>
    );
  }

  const errorCount =
    Object.keys(errors).filter((key) => key !== "timeSlots").length +
    (errors.timeSlots ? errors.timeSlots.filter(Boolean).length : 0);

  return (
    <main className="create-listing-page">
      <div className="create-listing-container">
        <h1>Create Tutor Listing</h1>
        <p className="create-listing-intro">
          Offer tutoring for one SFSU course or topic. A moderator reviews each listing before it
          appears in search.
        </p>

        <form className="create-listing-form" onSubmit={handleSubmit} noValidate>

          {triedSubmit && errorCount > 0 && (
            <div className="error-summary" role="alert" tabIndex={-1} ref={errorSummaryRef}>
              Please fix {errorCount} {errorCount === 1 ? "problem" : "problems"} below before submitting.
            </div>
          )}

          {/* ---------- Listing details ---------- */}
          <fieldset className="create-listing-fieldset">
            <legend>Listing Details</legend>

            <div className="field">
              <label htmlFor="title">Title</label>
              <input
                id="title"
                type="text"
                maxLength={TITLE_MAX}
                placeholder="e.g. Data Structures Exam Prep"
                value={form.title}
                onChange={(event) => updateForm({ title: event.target.value })}
                aria-invalid={Boolean(errors.title)}
                aria-describedby={errors.title ? "title-error" : undefined}
              />
              <FieldError id="title-error" message={errors.title} />
            </div>

            <div className="field">
              <label htmlFor="description">Description</label>
              <textarea
                id="description"
                rows={5}
                maxLength={DESCRIPTION_MAX}
                placeholder="What will you cover, and who is this for?"
                value={form.description}
                onChange={(event) => updateForm({ description: event.target.value })}
                aria-invalid={Boolean(errors.description)}
                aria-describedby={errors.description ? "description-error description-count" : "description-count"}
              />
              <span id="description-count" className="hint">
                {form.description.length}/{DESCRIPTION_MAX} characters
              </span>
              <FieldError id="description-error" message={errors.description} />
            </div>
          </fieldset>

          {/* ---------- Course or topic ---------- */}
          <fieldset className="create-listing-fieldset">
            <legend>What It Covers</legend>

            <div className="choice-row" role="radiogroup" aria-label="Listing covers">
              <label className="choice">
                <input
                  type="radio"
                  name="coverType"
                  checked={form.coverType === "course"}
                  onChange={() => updateForm({ coverType: "course" })}
                />
                An SFSU course
              </label>
              <label className="choice">
                <input
                  type="radio"
                  name="coverType"
                  checked={form.coverType === "topic"}
                  onChange={() => updateForm({ coverType: "topic" })}
                />
                A topic (not a specific course)
              </label>
            </div>

            {form.coverType === "course" ? (
              <div className="field">
                <label htmlFor="course">Course</label>
                <select
                  id="course"
                  value={form.courseId}
                  onChange={(event) => updateForm({ courseId: event.target.value })}
                  aria-invalid={Boolean(errors.course)}
                  aria-describedby={errors.course ? "course-error course-hint" : "course-hint"}
                >
                  <option value="">Choose a course</option>
                  {courseOptions.map((course) => (
                    <option key={course.course_id} value={course.course_id}>
                      {course.code} – {course.name}
                    </option>
                  ))}
                </select>
                <span id="course-hint" className="hint">Only courses on your tutor profile are listed.</span>
                <FieldError id="course-error" message={errors.course} />
              </div>
            ) : (
              <div className="field">
                <label htmlFor="topic">Topic</label>
                <select
                  id="topic"
                  value={form.topicId}
                  onChange={(event) => updateForm({ topicId: event.target.value })}
                  aria-invalid={Boolean(errors.topic)}
                  aria-describedby={errors.topic ? "topic-error" : undefined}
                >
                  <option value="">Choose a topic</option>
                  {options.subjectTopics.map((topic) => (
                    <option key={topic.tag_id} value={topic.tag_id}>{topic.name}</option>
                  ))}
                </select>
                <FieldError id="topic-error" message={errors.topic} />
              </div>
            )}

            <div className="field">
              <span className="label">
                Tags <span className="optional">(optional)</span>
              </span>
              <div className="tag-list">
                {options.tags.map((tag) => {
                  const selected = form.tagIds.includes(tag.tag_id);

                  return (
                    <label key={tag.tag_id} className={selected ? "tag selected" : "tag"}>
                      <input type="checkbox" checked={selected} onChange={() => toggleTag(tag.tag_id)} />
                      {tag.name}
                    </label>
                  );
                })}
              </div>
            </div>
          </fieldset>

          {/* ---------- Format ---------- */}
          <fieldset className="create-listing-fieldset">
            <legend>Session Format</legend>

            <div className="field-row">
              <div className="field">
                <label htmlFor="sessionLength">Session length</label>
                <select
                  id="sessionLength"
                  value={form.sessionLength}
                  onChange={(event) => updateForm({ sessionLength: event.target.value })}
                  aria-invalid={Boolean(errors.sessionLength)}
                >
                  {options.sessionLengths.map((minutes) => (
                    <option key={minutes} value={minutes}>{minutes} minutes</option>
                  ))}
                </select>
                <FieldError message={errors.sessionLength} />
              </div>

              <div className="field">
                <span className="label" id="modality-label">Modality</span>
                <div className="choice-row" role="radiogroup" aria-labelledby="modality-label">
                  {modalityOptions.map((modality) => (
                    <label key={modality} className="choice">
                      <input
                        type="radio"
                        name="modality"
                        checked={form.modality === modality}
                        onChange={() => updateForm({ modality })}
                      />
                      {modality}
                    </label>
                  ))}
                </div>
                <FieldError message={errors.modality} />
              </div>
            </div>
          </fieldset>

          {/* ---------- Availability ---------- */}
          <fieldset className="create-listing-fieldset">
            <legend>Dates and Times Offered</legend>
            <p className="hint">Add each date you can tutor. Students request sessions within these times.</p>

            {form.times.map((slot, index) => {
              const slotError = errors.timeSlots?.[index];
              const errorId = `slot-${index}-error`;

              return (
                <div key={index} className={slotError ? "time-slot has-error" : "time-slot"}>
                  <span className="slot-number" aria-hidden="true">#{index + 1}</span>

                  <label>
                    Date
                    <input
                      type="date"
                      min={today}
                      value={slot.date}
                      onChange={(event) => updateTimeSlot(index, "date", event.target.value)}
                      aria-invalid={Boolean(slotError)}
                      aria-describedby={slotError ? errorId : undefined}
                    />
                  </label>

                  <label>
                    Start
                    <input
                      type="time"
                      value={slot.start}
                      onChange={(event) => updateTimeSlot(index, "start", event.target.value)}
                      aria-invalid={Boolean(slotError)}
                      aria-describedby={slotError ? errorId : undefined}
                    />
                  </label>

                  <label>
                    End
                    <input
                      type="time"
                      value={slot.end}
                      onChange={(event) => updateTimeSlot(index, "end", event.target.value)}
                      aria-invalid={Boolean(slotError)}
                      aria-describedby={slotError ? errorId : undefined}
                    />
                  </label>

                  <button
                    type="button"
                    className="remove-slot"
                    onClick={() => updateForm({ times: form.times.filter((_, i) => i !== index) })}
                    aria-label={`Remove time #${index + 1}`}
                    disabled={form.times.length === 1}
                  >
                    Remove
                  </button>

                  {slotError && <p id={errorId} className="field-error slot-error">{slotError}</p>}
                </div>
              );
            })}

            <FieldError message={errors.times} />

            <button
              type="button"
              className="add-slot"
              onClick={() => updateForm({ times: [...form.times, emptyTimeSlot()] })}
            >
              + Add another date
            </button>
          </fieldset>

          {submitError && <p className="field-error" role="alert">{submitError}</p>}

          <div className="form-actions">
            <button type="submit" className="primary-button" disabled={submitting}>
              {submitting ? "Submitting..." : "Submit Listing"}
            </button>
            <Link to="/dashboard" className="secondary-button">Cancel</Link>
          </div>
        </form>
      </div>
    </main>
  );
}

function FieldError({ id, message }) {
  if (!message) {
    return null;
  }

  return <p id={id} className="field-error">{message}</p>;
}

// "2026-11-20" -> "Fri, Nov 20, 2026" (read as a local date, not UTC)
function formatDate(date) {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

// "14:30" -> "2:30 PM"
function formatTime(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

// Shown after a successful submit: the listing is now waiting for a moderator
function Confirmation({ listing, options, onStartOver }) {
  const course = options.courses.find((item) => item.course_id === listing.course_id);
  const topic = options.subjectTopics.find((item) => listing.tag_ids.includes(item.tag_id));
  const tagNames = options.tags
    .filter((tag) => listing.tag_ids.includes(tag.tag_id))
    .map((tag) => tag.name);

  return (
    <section className="confirmation" aria-live="polite">
      <h1>Listing Submitted</h1>

      <div className="pending-notice" role="status">
        <span className="status-badge">Pending approval</span>
        <p>
          <strong>{listing.title}</strong> was submitted and is pending approval by a moderator.
          It will appear in search once it's approved.
        </p>
      </div>

      <dl className="summary">
        <dt>Covers</dt>
        <dd>{course ? `${course.code} – ${course.name}` : `${topic?.name} (topic)`}</dd>

        <dt>Format</dt>
        <dd>{listing.session_length} minutes · {listing.session_modality}</dd>

        {tagNames.length > 0 && (
          <>
            <dt>Tags</dt>
            <dd>{tagNames.join(", ")}</dd>
          </>
        )}

        <dt>Dates and times</dt>
        <dd>
          <ul>
            {listing.availability.map((slot, index) => (
              <li key={index}>
                {formatDate(slot.available_date)}, {formatTime(slot.start_time)} – {formatTime(slot.end_time)}
              </li>
            ))}
          </ul>
        </dd>

        <dt>Description</dt>
        <dd className="summary-description">{listing.description}</dd>
      </dl>

      <div className="form-actions">
        <button type="button" className="primary-button" onClick={onStartOver}>
          Create Another Listing
        </button>
        <Link to="/dashboard" className="secondary-button">Back to Dashboard</Link>
      </div>
    </section>
  );
}

export default CreateListingPage;
