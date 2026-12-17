import useActionConfirmation from "../components/useActionConfirmation";
import Loading from "../components/Loading";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { getListingFormOptions, createListing } from "../services/listingService";
import { validateListing, errorsForStep, TITLE_MAX, DESCRIPTION_MAX } from "../utils/validateListing";
import { RECURRENCES, calculateEndTime, describeDates, importProfileRows, recurrenceLabel, rowToSlot, slotToRow } from "../utils/listingAvailability";
import { formatTime, getToday, timeOptions, toMinutes } from "../utils/formatDateTime";
import MultiSelectDropdown from "../components/MultiSelectDropdown";
import { canCreateListings, listingBlockedMessage } from "../utils/listingAccess";
import "../stylesheet/CreateListingPage.css";

// Tutors submit a Tutor Listing here. Fields follow the TUTOR_LISTING table in
// schema.sql. New listings start Pending until a moderator approves them.
// The form is a step-by-step wizard: each step shows one section, and all
// answers live in one `form` object so going back never loses anything.
// Each time slot is offered once or repeats daily, weekly, or every two
// weeks until an optional end date (the AVAILABILITY table).
// Listing submission is unavailable until the server supports creating listings.
// The server now supports creating listings with independent schedules.

const STEPS = ["Listing Details", "Services", "Session Format", "Availability", "Review & Submit"];
const REVIEW_STEP = STEPS.length - 1;

function emptyTimeSlot() {
  return { startDate: "", start: "", end: "", recurrence: "Once", endDate: "", fromProfile: false };
}

const emptyForm = {
  title: "",
  description: "",
  coverType: "course", // "course" or "topic"
  courseIds: [],       // one listing is created per course
  topicIds: [],        // Subject Tags of a topic-only listing
  tagIds: [],
  sessionLength: "60",
  modality: "",
  schedules: {},
};

// Adds the id if it's missing, removes it if it's there
function toggleId(list, id) {
  return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

// Each selected course or topic has its own schedule.
function selectedServices(form, options) {
  if (form.coverType === "course") {
    return options.courses.filter((course) => form.courseIds.includes(course.course_id)).map((course) => ({
      key: `course-${course.course_id}`,
      course_id: course.course_id,
      label: `${course.code} – ${course.name}`,
    }));
  }
  return options.subjectTopics.filter((topic) => form.topicIds.includes(topic.tag_id)).map((topic) => ({
    key: `topic-${topic.tag_id}`,
    topic_id: topic.tag_id,
    label: topic.name,
  }));
}

function getSchedule(form, key) {
  const slots = form.schedules[key] || [emptyTimeSlot()];
  return slots.map((slot) => ({
    ...slot,
    end: calculateEndTime(slot.start, form.sessionLength),
  }));
}

function sortSlots(slots) {
  return [...slots].sort((a, b) => (a.startDate + a.start).localeCompare(b.startDate + b.start));
}

// Identifies a slot's schedule so imports don't add duplicates
function slotKey(slot) {
  return [slot.startDate, slot.start, slot.end, slot.recurrence, slot.endDate].join("|");
}

// How many problems an error object holds (each bad time slot counts once)
function countErrors(errors) {
  return (
    Object.keys(errors).filter((key) => key !== "timeSlots").length +
    (errors.timeSlots ? errors.timeSlots.filter(Boolean).length : 0)
  );
}

function CreateListingPage() {
  const { askConfirmation, confirmationDialog } = useActionConfirmation();
  const [options, setOptions] = useState(null);
  const [optionsError, setOptionsError] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [step, setStep] = useState(0);
  const [triedSteps, setTriedSteps] = useState(() => new Set());
  const [importMessage, setImportMessage] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const submissionRef = useRef(false);
  const [submitError, setSubmitError] = useState("");
  const [submitted, setSubmitted] = useState(null); // array of created listings

  const errorSummaryRef = useRef(null);
  const stepHeadingRef = useRef(null);
  const formRef = useRef(null);
  const slotListRef = useRef({});
  const focusHeadingNext = useRef(false);
  const scrollSlotsToEnd = useRef(null);
  const today = getToday();

  // Load the courses, topics, tags, and tutor profile for the form
  useEffect(() => {
    getListingFormOptions().then(setOptions).catch((error) => {
      setOptionsError(error.message || "Unable to load listing options.");
    });
  }, []);

  // After moving to another step: center the form in the window (so the user
  // doesn't have to scroll down again), then focus its heading so keyboard and
  // screen reader users start at the top of the new section.
  useEffect(() => {
    if (focusHeadingNext.current) {
      focusHeadingNext.current = false;

      const formEl = formRef.current;
      if (formEl) {
        // A form taller than the window is lined up by its top instead,
        // otherwise centering would hide the heading
        const fits = formEl.offsetHeight <= window.innerHeight;
        formEl.scrollIntoView({ behavior: "smooth", block: fits ? "center" : "start" });
      }

      // preventScroll: the scroll above already positioned the page
      stepHeadingRef.current?.focus({ preventScroll: true });
    }
  }, [step]);

  // After "+ Add another date", scroll the slot list to the new row
  useEffect(() => {
    const key = scrollSlotsToEnd.current;
    if (key && slotListRef.current[key]) {
      const list = slotListRef.current[key];
      list.scrollTop = list.scrollHeight;
      scrollSlotsToEnd.current = null;
    }
  }, [form.schedules]);

  if (optionsError) {
    return (
      <main className="create-listing-page">
        <div className="create-listing-container">
          <h1>Create Tutor Listing</h1>
          <p className="field-error" role="alert">{optionsError}</p>
          <Link to="/dashboard" className="secondary-button">Back to Dashboard</Link>
        </div>
      </main>
    );
  }

  if (!options) {
    return (
      <main className="create-listing-page">
        <Loading />
      </main>
    );
  }

  const { tutor } = options;

  // Listings belong to a Tutor Profile, so a student without one applies first
  if (!tutor) {
    return (
      <main className="create-listing-page">
        <div className="create-listing-container">
          <h1>Create Tutor Listing</h1>
          <div className="pending-notice" role="status">
            <p>
              You need a tutor profile before you can create listings. Apply to become a tutor,
              then come back once your profile is submitted.
            </p>
          </div>
          <div className="form-actions">
            <Link to="/profile/tutor/create" className="primary-button">Apply to Become a Tutor</Link>
            <Link to="/dashboard" className="secondary-button">Back to Dashboard</Link>
          </div>
        </div>
      </main>
    );
  }

  // A tutor whose tutor profile is not Approved is refused by the server, so
  // they get the red notice instead of a form they could never submit.
  if (!canCreateListings(tutor)) {
    return (
      <main className="create-listing-page">
        <div className="create-listing-container">
          <h1>Create Tutor Listing</h1>
          <div className="error-summary listing-blocked-notice" role="alert">
            {listingBlockedMessage(tutor.approval_status)}
          </div>
          <div className="form-actions">
            <Link to="/dashboard" className="secondary-button">Back to Dashboard</Link>
          </div>
        </div>
      </main>
    );
  }

  const profileAvailability = tutor.general_availability || [];

  // Only courses on the tutor's profile can be offered
  const courseOptions = options.courses.filter((course) => tutor.course_ids.includes(course.course_id));

  // The listing's modality has to fit the tutor profile's
  const modalityOptions = tutor.session_modality === "Both" ? options.modalities : [tutor.session_modality];

  // Errors are worked out from the current answers on every render, so each
  // message disappears as soon as it's fixed. A step only shows its errors
  // after the user has tried to leave it once.
  const services = selectedServices(form, options);
  const times = services.flatMap((service) => getSchedule(form, service.key));
  const allErrors = validateListing({ ...form, times }, tutor, today, options.blockedDates);
  const errors = triedSteps.has(step) ? errorsForStep(allErrors, step) : {};
  const errorCount = countErrors(errors);

  function updateForm(changes) {
    setForm((current) => ({ ...current, ...changes }));
  }

  function updateSchedule(key, slots) {
    setForm((current) => ({ ...current, schedules: { ...current.schedules, [key]: slots } }));
  }

  function toggleService(field, prefix, id) {
    const ids = toggleId(form[field], id);
    const schedules = { ...form.schedules };
    const key = `${prefix}-${id}`;
    if (!ids.includes(id)) {
      delete schedules[key];
    }
    updateForm({ [field]: ids, schedules });
    setImportMessage((current) => ({ ...current, [key]: "" }));
  }

  function updateTimeSlot(key, index, field, value) {
    const slots = getSchedule(form, key).map((slot, i) => {
      if (i !== index) {
        return slot;
      }

      // Once edited, a slot is no longer an untouched copy of the profile.
      // A one-time slot has no end date, so switching to Once clears it.
      const changed = { ...slot, [field]: value, fromProfile: false };
      if (field === "recurrence" && value === "Once") {
        changed.endDate = "";
      }
      return changed;
    });
    updateSchedule(key, slots);
  }

  function addTimeSlot(key) {
    scrollSlotsToEnd.current = key;
    updateSchedule(key, [...getSchedule(form, key), emptyTimeSlot()]);
  }

  function importFromProfile(key) {
    // Repeating profile times stay repeating, starting from their next date
    const profileSlots = importProfileRows(profileAvailability, today);
    const imported = [];
    let skipped = 0;
    for (const slot of profileSlots) {
      const end = calculateEndTime(slot.start, form.sessionLength);
      if (!end || toMinutes(end) > toMinutes(slot.end)) {
        skipped += 1;
      } else {
        imported.push({ ...slot, end, profileEnd: slot.end });
      }
    }

    // Drop blank rows, then add profile slots that aren't already in the list
    const kept = getSchedule(form, key).filter((slot) => slot.startDate || slot.start || slot.end);
    const existing = new Set(kept.map(slotKey));
    const added = imported.filter((slot) => !existing.has(slotKey(slot)));
    const slots = sortSlots([...kept, ...added]);
    if (slots.length === 0) {
      slots.push(emptyTimeSlot());
    }
    updateSchedule(key, slots);

    let message = "Your profile has no upcoming times to import.";
    if (added.length > 0) {
      message = `Added ${added.length} time slot(s) from your profile. Adjust them if needed.`;
    } else if (imported.length > 0) {
      message = "Your profile times are already in the list.";
    }
    if (skipped > 0) {
      if (imported.length === 0) {
        message = "";
      }
      message = `${message} ${skipped} profile time slot(s) were too short for this session length.`.trim();
    }
    setImportMessage((current) => ({ ...current, [key]: message }));
  }

  function goToStep(nextStep) {
    if (submissionRef.current) {
      return;
    }
    focusHeadingNext.current = true;
    setStep(nextStep);
    setSubmitError("");
  }

  function showErrorsFor(stepIndex) {
    setTriedSteps((current) => new Set(current).add(stepIndex));
    // Move focus to the error box so keyboard and screen reader users notice it
    setTimeout(() => errorSummaryRef.current?.focus(), 0);
  }

  function goNext() {
    if (countErrors(errorsForStep(allErrors, step)) > 0) {
      showErrorsFor(step);
      return;
    }
    goToStep(step + 1);
  }

  // Separate schedules cannot be submitted until the backend supports them.
  // The backend now supports separate schedules.
  async function submitListing(confirmed = false) {
    if (submissionRef.current) {
      return;
    }
    for (let index = 0; index < REVIEW_STEP; index += 1) {
      if (countErrors(errorsForStep(allErrors, index)) > 0) {
        goToStep(index);
        showErrorsFor(index);
        return;
      }
    }

    if (confirmed !== true) {
      askConfirmation(
        "Submit tutor listing?",
        "Your listing will be submitted for approval.",
        "Submit Listing",
        () => submitListing(true)
      );
      return;
    }

    submissionRef.current = true;
    setSubmitting(true);
    setSubmitError("");

    try {
      const listings = await createListing({
        title: form.title.trim(),
        description: form.description.trim(),
        session_length: Number(form.sessionLength),
        session_modality: form.modality,
        tag_ids: form.tagIds,
        services: services.map((service) => {
          const item = { availability: getSchedule(form, service.key).map(slotToRow) };
          if (service.course_id !== undefined) {
            item.course_id = service.course_id;
          } else {
            item.topic_id = service.topic_id;
          }
          return item;
        }),
      });
      setSubmitted(listings);
    } catch (error) {
      setSubmitError(error.message || "Unable to submit listing.");
    } finally {
      submissionRef.current = false;
      setSubmitting(false);
    }
  }

  // Pressing Enter in a field moves to the next step instead of submitting early
  function handleFormSubmit(event) {
    event.preventDefault();

    if (step === REVIEW_STEP) {
      submitListing();
    } else {
      goNext();
    }
  }

  function startOver() {
    setForm(emptyForm);
    setStep(0);
    setTriedSteps(new Set());
    setImportMessage({});
    setSubmitted(null);
  }

  if (submitted) {
    return (
      <main className="create-listing-page">
        <div className="create-listing-container">
          <Confirmation listings={submitted} options={options} onStartOver={startOver} />
        </div>
      </main>
    );
  }

  const listingCount = Math.max(services.length, 1);

  return (
    <main className="create-listing-page">
      <div className="create-listing-container">
        <h1>Create Tutor Listing</h1>
        <p className="create-listing-intro">
          Offer tutoring for SFSU courses or topics. A moderator reviews each listing before it
          appears in search.
        </p>

        <StepIndicator current={step} />

        <form className="create-listing-form" onSubmit={handleFormSubmit} noValidate ref={formRef}>

          {errorCount > 0 && (
            <div className="error-summary" role="alert" tabIndex={-1} ref={errorSummaryRef}>
              Please fix {errorCount} {errorCount === 1 ? "problem" : "problems"} below to continue.
            </div>
          )}

          <fieldset className="create-listing-fieldset">
            <legend className="visually-hidden">{STEPS[step]}</legend>
            <h2 className="step-heading" tabIndex={-1} ref={stepHeadingRef}>
              <span className="step-count">Step {step + 1} of {STEPS.length}</span>
              {STEPS[step]}
            </h2>

            {/* ---------- 1. Listing details ---------- */}
            {step === 0 && (
              <>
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
              </>
            )}

            {/* ---------- 2. Services: courses or topics ---------- */}
            {step === 1 && (
              <>
                <div className="choice-row" role="radiogroup" aria-label="Listing covers">
                  <label className="choice">
                    <input
                      type="radio"
                      name="coverType"
                      checked={form.coverType === "course"}
                      onChange={() => updateForm({ coverType: "course" })}
                    />
                    SFSU courses
                  </label>
                  <label className="choice">
                    <input
                      type="radio"
                      name="coverType"
                      checked={form.coverType === "topic"}
                      onChange={() => updateForm({ coverType: "topic" })}
                    />
                    Topics (not a specific course)
                  </label>
                </div>

                {form.coverType === "course" ? (
                  <div className="field">
                    <span className="label" id="courses-label">Courses</span>
                    <span id="courses-hint" className="hint">
                      Choose one or more from your tutor profile. We'll create a separate listing for each
                      course so students can find it by course number.
                    </span>
                    <MultiSelectDropdown
                      labelId="courses-label"
                      placeholder="Choose courses"
                      describedBy={errors.course ? "courses-hint course-error" : "courses-hint"}
                      invalid={Boolean(errors.course)}
                      items={courseOptions.map((course) => ({
                        id: course.course_id,
                        label: `${course.code} – ${course.name}`,
                      }))}
                      selected={form.courseIds}
                      onToggle={(id) => toggleService("courseIds", "course", id)}
                    />
                    <FieldError id="course-error" message={errors.course} />
                  </div>
                ) : (
                  <div className="field">
                    <span className="label" id="topics-label">Topics</span>
                    <span id="topics-hint" className="hint">Choose one or more.</span>
                    <MultiSelectDropdown
                      labelId="topics-label"
                      placeholder="Choose topics"
                      describedBy={errors.topic ? "topics-hint topic-error" : "topics-hint"}
                      invalid={Boolean(errors.topic)}
                      items={options.subjectTopics.map((topic) => ({ id: topic.tag_id, label: topic.name }))}
                      selected={form.topicIds}
                      onToggle={(id) => toggleService("topicIds", "topic", id)}
                    />
                    <FieldError id="topic-error" message={errors.topic} />
                  </div>
                )}

                <div className="field">
                  <span className="label" id="tags-label">
                    Tags <span className="optional">(optional)</span>
                  </span>
                  <MultiSelectDropdown
                    labelId="tags-label"
                    placeholder="Choose tags"
                    items={options.tags.map((tag) => ({ id: tag.tag_id, label: tag.name, group: tag.category }))}
                    selected={form.tagIds}
                    onToggle={(id) => updateForm({ tagIds: toggleId(form.tagIds, id) })}
                  />
                </div>
              </>
            )}

            {/* ---------- 3. Session format ---------- */}
            {step === 2 && (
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
            )}

            {/* ---------- 4. Availability ---------- */}
            {step === 3 && (
              <>
                <p className="hint">
                  Add the times you can tutor for each selected course or topic. A time can happen once or repeat daily, weekly, or every
                  two weeks, with an optional end date. Blocked campus dates are not available from the server yet.
                  Students request sessions within these times.
                </p>

                {services.map((service, serviceIndex) => {
                  const slots = getSchedule(form, service.key);
                  let offset = 0;
                  for (let i = 0; i < serviceIndex; i++) {
                    offset += getSchedule(form, services[i].key).length;
                  }
                  return (
                    <fieldset key={service.key} className="create-listing-fieldset service-schedule">
                      <legend>{service.label}</legend>
                      <div className="slot-toolbar">
                        <span className="slot-count">
                          {slots.length} time {slots.length === 1 ? "slot" : "slots"}
                        </span>
                        <button
                          type="button"
                          className="import-slots"
                          onClick={() => importFromProfile(service.key)}
                          disabled={profileAvailability.length === 0}
                          aria-describedby={profileAvailability.length === 0 ? `no-profile-hours-${service.key}` : undefined}
                        >
                          Import from my profile
                        </button>
                      </div>

                      {profileAvailability.length === 0 && (
                        <p id={`no-profile-hours-${service.key}`} className="hint">Your tutor profile has no availability yet.</p>
                      )}

                      <p className="import-message" role="status">{importMessage[service.key]}</p>

                      <div className="time-slot-list" ref={(element) => { slotListRef.current[service.key] = element; }}>
                        {slots.map((slot, index) => {
                          let slotError;
                          if (errors.timeSlots) {
                            slotError = errors.timeSlots[offset + index];
                          }
                          const errorId = `slot-${service.key}-${index}-error`;

                          return (
                            <div key={index} className={slotError ? "time-slot has-error" : "time-slot"}>
                              <span className="slot-number" aria-hidden="true">#{offset + index + 1}</span>

                              <label>
                                {slot.recurrence === "Once" ? "Date" : "Starts"}
                                <input
                                  type="date"
                                  min={today}
                                  value={slot.startDate}
                                  onChange={(event) => updateTimeSlot(service.key, index, "startDate", event.target.value)}
                                  aria-invalid={Boolean(slotError)}
                                  aria-describedby={slotError ? errorId : undefined}
                                />
                              </label>

                              <label>
                                Repeats
                                <select
                                  value={slot.recurrence}
                                  onChange={(event) => updateTimeSlot(service.key, index, "recurrence", event.target.value)}
                                >
                                  {RECURRENCES.map((recurrence) => (
                                    <option key={recurrence} value={recurrence}>
                                      {recurrenceLabel(recurrence, slot.startDate)}
                                    </option>
                                  ))}
                                </select>
                              </label>

                              <label>
                                Start
                                <select
                                  value={slot.start}
                                  onChange={(event) => updateTimeSlot(service.key, index, "start", event.target.value)}
                                  aria-invalid={Boolean(slotError)}
                                  aria-describedby={slotError ? errorId : undefined}
                                >
                                  <option value="">Select time</option>
                                  {timeOptions(slot.start).map((option) => (
                                    <option key={option.value} value={option.value}>{option.label}</option>
                                  ))}
                                </select>
                              </label>

                              <label>
                                End (automatic)
                                <input
                                  type="text"
                                  value={formatTime(slot.end)}
                                  readOnly
                                  aria-invalid={Boolean(slotError)}
                                  aria-describedby={slotError ? errorId : undefined}
                                />
                              </label>

                              {/* Only repeating times have an end date; empty = no end */}
                              {slot.recurrence !== "Once" && (
                                <label>
                                  <span>
                                    Ends <span className="optional">(optional)</span>
                                  </span>
                                  <input
                                    type="date"
                                    min={slot.startDate || today}
                                    value={slot.endDate}
                                    onChange={(event) => updateTimeSlot(service.key, index, "endDate", event.target.value)}
                                    aria-invalid={Boolean(slotError)}
                                    aria-describedby={slotError ? errorId : undefined}
                                  />
                                </label>
                              )}

                              <button
                                type="button"
                                className="remove-slot"
                                onClick={() => updateSchedule(service.key, slots.filter((_, i) => i !== index))}
                                aria-label={`Remove time #${index + 1}`}
                                disabled={slots.length === 1}
                              >
                                Remove
                              </button>

                              {slot.fromProfile && <span className="from-profile-badge">From profile</span>}
                              {slotError && <p id={errorId} className="field-error slot-error">{slotError}</p>}
                            </div>
                          );
                        })}
                      </div>

                      <button type="button" className="add-slot" onClick={() => addTimeSlot(service.key)}>
                        + Add another time
                      </button>
                    </fieldset>
                  );
                })}
                <FieldError message={errors.times} />
              </>
            )}

            {/* ---------- 5. Review ---------- */}
            {step === REVIEW_STEP && (
              <>
                <p className="hint">Check your answers. Use Edit to change a section.</p>
                {listingCount > 1 && (
                  <p className="review-note">
                    This will create <strong>{listingCount} listings</strong>, one per course or topic, with the shared details and individual schedules below.
                  </p>
                )}
                <ListingSummary
                  sections={summarizeForm(form, options)}
                  onEdit={(stepIndex) => goToStep(stepIndex)}
                />
              </>
            )}
          </fieldset>

          {submitError && <p className="field-error" role="alert">{submitError}</p>}

          <div className="step-nav">
            <div className="step-nav-back">
              {step > 0 && (
                <button type="button" className="secondary-button" onClick={() => goToStep(step - 1)} disabled={submitting}>
                  Previous
                </button>
              )}
              <Link to="/dashboard" className="cancel-link">Cancel</Link>
            </div>

            <button type="submit" className="primary-button" disabled={submitting}>
              {step < REVIEW_STEP - 1 && "Next"}
              {step === REVIEW_STEP - 1 && "Review"}
              {step === REVIEW_STEP &&
                (submitting ? "Submitting..." : listingCount > 1 ? `Submit ${listingCount} Listings` : "Submit Listing")}
            </button>
          </div>
        </form>
      </div>
    {confirmationDialog}
    </main>
  );
}

// Numbered progress bar across the top of the wizard
function StepIndicator({ current }) {
  return (
    <ol className="step-indicator" aria-label="Progress">
      {STEPS.map((label, index) => {
        const state = index < current ? "done" : index === current ? "current" : "upcoming";

        return (
          <li key={label} className={`step-item ${state}`} aria-current={index === current ? "step" : undefined}>
            <span className="step-dot" aria-hidden="true">{state === "done" ? "✓" : index + 1}</span>
            <span className="step-label">
              {label}
              {state === "done" && <span className="visually-hidden"> (completed)</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function FieldError({ id, message }) {
  if (!message) {
    return null;
  }

  return <p id={id} className="field-error">{message}</p>;
}

// Builds the summary sections shown on the Review step and the Confirmation
// screen. `step` says which wizard step the Edit button goes back to.
function buildSummary({ title, description, courseIds, topicIds, tagIds, sessionLength, modality, slots }, options) {
  const courseNames = options.courses
    .filter((course) => courseIds.includes(course.course_id))
    .map((course) => `${course.code} – ${course.name}`);
  const topicNames = options.subjectTopics.filter((topic) => topicIds.includes(topic.tag_id)).map((topic) => topic.name);
  const tagNames = options.tags.filter((tag) => tagIds.includes(tag.tag_id)).map((tag) => tag.name);

  return [
    {
      title: "Listing Details",
      step: 0,
      rows: [
        ["Title", title],
        ["Description", <span className="summary-description">{description}</span>],
      ],
    },
    {
      title: "Services",
      step: 1,
      rows: [
        courseNames.length > 0
          ? [courseNames.length > 1 ? "Courses" : "Course", <SummaryList items={courseNames} />]
          : [topicNames.length > 1 ? "Topics" : "Topic", <SummaryList items={topicNames} />],
        ...(tagNames.length > 0 ? [["Tags", tagNames.join(", ")]] : []),
      ],
    },
    {
      title: "Session Format",
      step: 2,
      rows: [
        ["Length", `${sessionLength} minutes`],
        ["Modality", modality],
      ],
    },
    {
      title: "Availability",
      step: 3,
      rows: [
        [
          slots.length === 1 ? "1 time slot" : `${slots.length} time slots`,
          <SummaryList
            items={slots.map((slot) => `${describeDates(slot)}, ${formatTime(slot.start)} – ${formatTime(slot.end)}`)}
          />,
        ],
      ],
    },
  ];
}

function summarizeForm(form, options) {
  const isTopic = form.coverType === "topic";

  const sections = buildSummary(
    {
      title: form.title.trim(),
      description: form.description.trim(),
      courseIds: isTopic ? [] : form.courseIds,
      topicIds: isTopic ? form.topicIds : [],
      tagIds: form.tagIds,
      sessionLength: form.sessionLength,
      modality: form.modality,
      slots: [],
    },
    options
  );
  const availability = sections.find((section) => section.step === 3);
  availability.rows = selectedServices(form, options).map((service) => [
    service.label,
    <SummaryList items={sortSlots(getSchedule(form, service.key)).map((slot) => `${describeDates(slot)}, ${formatTime(slot.start)} – ${formatTime(slot.end)}`)} />,
  ]);
  return sections;
}

function summarizeListings(listings, options) {
  const first = listings[0];
  const subjectIds = options.subjectTopics.map((topic) => topic.tag_id);
  const topicIds = [];
  for (const listing of listings) {
    for (const id of listing.tag_ids) {
      if (subjectIds.includes(id) && !topicIds.includes(id)) {
        topicIds.push(id);
      }
    }
  }

  const sections = buildSummary(
    {
      title: first.title,
      description: first.description,
      courseIds: listings.map((listing) => listing.course_id).filter((id) => id !== null),
      topicIds,
      tagIds: first.tag_ids,
      sessionLength: first.session_length,
      modality: first.session_modality,
      slots: [],
    },
    options
  );
  const availability = sections.find((section) => section.step === 3);
  availability.rows = listings.map((listing) => {
    let label = "Topic listing";
    const course = options.courses.find((item) => item.course_id === listing.course_id);
    const topic = options.subjectTopics.find((item) => listing.tag_ids.includes(item.tag_id));
    if (course) {
      label = `${course.code} – ${course.name}`;
    } else if (topic) {
      label = topic.name;
    }
    const slots = listing.availability.map((row) => rowToSlot(row));
    return [label, <SummaryList items={sortSlots(slots).map((slot) => `${describeDates(slot)}, ${formatTime(slot.start)} – ${formatTime(slot.end)}`)} />];
  });
  return sections;
}

function SummaryList({ items }) {
  return (
    <ul>
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </ul>
  );
}

// One card per section. With `onEdit`, each card gets an Edit button.
function ListingSummary({ sections, onEdit }) {
  return (
    <div className="review-sections">
      {sections.map((section) => (
        <section key={section.title} className="review-section">
          <div className="review-section-header">
            <h3>{section.title}</h3>
            {onEdit && (
              <button
                type="button"
                className="edit-link"
                onClick={() => onEdit(section.step)}
                aria-label={`Edit ${section.title}`}
              >
                Edit
              </button>
            )}
          </div>
          <dl className="summary">
            {section.rows.map(([term, value]) => (
              <div key={term} className="summary-row">
                <dt>{term}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}

// Shown after a successful submit: the listings are now waiting for a moderator
function Confirmation({ listings, options, onStartOver }) {
  const count = listings.length;

  return (
    <section className="confirmation" aria-live="polite">
      <h1>{count > 1 ? `${count} Listings Submitted` : "Listing Submitted"}</h1>

      <div className="pending-notice" role="status">
        <span className="status-badge">Pending approval</span>
        <p>
          <strong>{listings[0].title}</strong>{" "}
          {count > 1
            ? `was submitted as ${count} listings, one per course or topic. Each one is pending approval by a moderator and will appear in search once it's approved.`
            : "was submitted and is pending approval by a moderator. It will appear in search once it's approved."}
        </p>
      </div>

      <ListingSummary sections={summarizeListings(listings, options)} />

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