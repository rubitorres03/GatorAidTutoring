import useThreeEntryScroll from "../hooks/useThreeEntryScroll";
import "../stylesheet/ListingSessions.css";
import { useLocation as useSearchLocation } from "react-router-dom";
import useActionConfirmation from "../components/useActionConfirmation";
import Loading from "../components/Loading";

import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import MessagePage from "./MessagePage";
import { DetailHeader, ProfileIdentity, DetailInformation, DetailDescription, CourseList, TagList } from "../components/ProfileListingParts";
import { getListingSessions, getStudentAppointments, requestAppointment } from "../services/appointmentService";
import { formatShortDate, formatTime } from "../utils/formatDateTime";
import { getCurrentAccountId, onCurrentAccountChange } from "../services/currentAccount";
import ErrorPopup from "../components/ErrorPopup";
import { useErrorPopup } from "../components/useErrorPopup";


function ListingDetailsPage() {
  useThreeEntryScroll(".listing-session-scroll");
  const searchLocation = useSearchLocation();
  const { askConfirmation, confirmationDialog } = useActionConfirmation();
  const { id } = useParams();
  const [listing, setListing] = useState(null);
  const [tutor, setTutor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const days = { Monday: "M", Tuesday: "T", Wednesday: "W", Thursday: "TH", Friday: "F", Saturday: "ST", Sunday: "S"};
  const [sessions, setSessions] = useState([]);
  const [sessionsLoading, setSessionsLoading] = useState(true);       //variables store the upcoming sessions and their loading/error states
  const [sessionsError, setSessionsError] = useState("");
  const [accountId, setAccountId] = useState(getCurrentAccountId);
  const [appointmentHistory, setAppointmentHistory] = useState(null);
  const [appointmentHistoryError, setAppointmentHistoryError] = useState("");
  const [requesting, setRequesting] = useState([]);
  // A failed session request shows in the red pop-up
  const { notice, showError, closeError } = useErrorPopup();
  const [requestSuccess, setRequestSuccess] = useState("");
  const [conflicts, setConflicts] = useState([]);
  const [pendingSession, setPendingSession] = useState(null);

  let tutorPicture = "";
  if (tutor && tutor.profile_picture_url) {
    tutorPicture = tutor.profile_picture_url;
  }
  const tutorMajor = tutor?.major || "Not specified";
  const sessionLength = listing?.session_length || listing?.sessionLength || "Not specified";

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

  useEffect(() => {
    let active = true;

    //loads the listing
    async function loadSessions() {
        setSessionsLoading(true);
        setSessionsError("");
        setSessions([]);

        try {
            const data = await getListingSessions(id);

            if (active) {
                setSessions(data);
            }
        } catch (error) {
            if (active) {
                setSessionsError(error.message);
            }
        } finally {
            if (active) {
                setSessionsLoading(false);
            }
        }
    }

    loadSessions();

    return () => {
        active = false;
    };
}, [id, accountId]);
  
  // automatically updates the request buttons when user logs in or out
  useEffect(() => {
    return onCurrentAccountChange(() => {
      setAccountId(getCurrentAccountId());
    });
  }, []);

  useEffect(() => {
    let active = true;
    setAppointmentHistory(null);
    setAppointmentHistoryError("");

    async function loadAppointmentHistory() {
      if (!accountId) return;

      try {
        const data = await getStudentAppointments();
        if (!Array.isArray(data)) {
          throw new Error("Unable to verify existing requests.");
        }
        if (active) {
          setAppointmentHistory({ accountId, listingId: id, appointments: data });
        }
      } catch (error) {
        if (active) {
          setAppointmentHistoryError(error.message || "Unable to verify existing requests.");
        }
      }
    }

    loadAppointmentHistory();
    return () => {
      active = false;
    };
  }, [accountId, id]);

  //determine whether current user can request a session and this checks
  // based off if it can go through or if it can verify their history to see
  // if they already requested one.
  function getRequestProblem(session) {
    if (!accountId) {
      return "Log in to request";
    }
    if (accountId === Number(listing?.tutorId)) {
      return "Your own listing";
    }
    if (session.my_status === "Confirmed") {
      return "Confirmed";
    }
    if (session.my_status === "Requested") {
      return "In Queue";
    }
    if (appointmentHistoryError) {
      return "Unable to verify requests";
    }
    if (!appointmentHistory || appointmentHistory.accountId !== accountId || appointmentHistory.listingId !== id) {
      return "Checking requests...";
    }
    const existingRequest = appointmentHistory.appointments.some((appointment) => {
      return ["Requested", "Confirmed"].includes(appointment.appointment_status) && Number(appointment.tutor_listing_id) === Number(session.tutor_listing_id) &&
        appointment.appointment_date === session.session_date &&
        String(appointment.appointment_time).slice(0, 5) === String(session.session_time).slice(0, 5);
    });
    if (existingRequest || session.my_status) {
      return "Already requested";
    }
    if (session.is_booked) {
      return "Booked";
    }
    if (session.is_full) {
      return "Queue is full";
    }
    return "";
  }

  // Handles a student's request for a tutoring session
  async function handleRequest(session, allowOverlap = false) {
    const sessionKey = `${session.tutor_listing_id}-${session.session_date}-${session.session_time}`;
    
    if (getRequestProblem(session) || requesting.includes(sessionKey)) {
      return;
    }
    setRequesting((previous) => [...previous, sessionKey]);
    
    closeError();
    setRequestSuccess("");
    setConflicts([]);
    setPendingSession(null);

    try {
      await requestAppointment( {
        tutor_listing_id: session.tutor_listing_id,
        appointment_date: session.session_date,
        appointment_time: session.session_time,
        allow_overlap: allowOverlap,
      });

      // reload session availability 
      try {
        const updatedSessions = await getListingSessions(id);
        setSessions(updatedSessions);
        setSessionsError("");
      } catch {
        setSessionsError("Your request was submitted, but availability could not be refreshed. Please refresh the page.");
      }
      
      setRequestSuccess(
          "Session requested successfully! You are now in the queue."
      );

  } catch (error) {
    //display overlap appointments
    if (error.status === 409 && Array.isArray(error.conflicts) && error.conflicts.length > 0) {
      setConflicts(error.conflicts);
      setPendingSession(session);
    } else {
      showError(error.message || "Unable to request this session.");
    }
  } finally {
      setRequesting((previous) =>
      previous.filter((key) => key !== sessionKey));
  }
}

  return (
    <main className="detail-page">
      <ErrorPopup notice={notice} onClose={closeError} />
      <DetailHeader
      title="Tutor Listing"
      subtitle="Explore tutoring details, availability, and upcoming sessions." />
      <div className="detail-container">
        <Link className="detail-back" to={{
          pathname: "/listings",
          search: searchLocation.state?.returnSearch
            ? `?${searchLocation.state.returnSearch}` : ""
        }}>← Back to search results</Link>
        {loading && <Loading />}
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
            <section className="detail-card">
              <h2>Upcoming Sessions</h2>
              <p>Choose a tutoring session that works for you.</p>

              {requestSuccess && ( <p className="listing-request-success" role="status"> {requestSuccess} </p>)}

              {conflicts.length > 0 && pendingSession && (<div className="listing-conflict-warning" role="alert">
                <h3>Scheduling Conflicts</h3>
                <p>This session overlaps with an existing appointment.</p>

                {conflicts.map((conflict) => (<div className="listing-conflict-item"
                key={conflict.appointment_id}
                > 
                <strong>
                  {conflict.listing_title || "Tutoring session"}
                </strong>
                <p>
                  {formatShortDate(conflict.appointment_date)}
                  {" . "}
                  {formatTime(conflict.appointment_time)}
                  {" - "}
                  {formatTime(conflict.end_time)}
                </p>

                <p>{conflict.appointment_status}</p>
              </div>
              ))}
              <p>Would you like to request this session anyway?</p>

              <div className="listing-conflict-actions">
                <button
                type="button"
                className="listing-session-button"
                disabled={requesting.length > 0 || Boolean(getRequestProblem(pendingSession))}
                onClick={() => handleRequest(pendingSession, true)}
                >
                  Request Anyway
                </button>

                <button
                    type="button"
                    className="detail-secondary"
                    disabled={requesting.length > 0}
                    onClick={() => {
                      setConflicts([]);
                      setPendingSession(null);
                    }} 
                  >
                    Cancel
                    </button>     
              </div>
            </div>
          )}

              {sessionsLoading && (<Loading small />)}

              {sessionsError && (<p role="alert">{sessionsError}</p>)}

              {!sessionsLoading && !sessionsError && sessions.length === 0 && (<p>No upcoming sessions available.</p>)}

              <div
                className="listing-session-scroll"
                role="region"
                aria-label="Upcoming tutoring sessions"
                tabIndex={sessions.length > 3 ? 0 : undefined}
              >
              {!sessionsLoading && !sessionsError && sessions.map((session) => (
                <div className="listing-session-row"
                key={`${session.tutor_listing_id}-${session.session_date}-${session.session_time}`}
                >
                  <div className="listing-session-info listing-session-highlight">
                    <h3>{formatShortDate(session.session_date)}</h3>
                    <p>
                      {formatTime(session.session_time)} -{" "}
                      {formatTime(session.end_time)}
                    </p>

                    <p>
                      {session.queue_count}
                      {Number.isInteger(session.queue_limit)
                        ? ` of ${session.queue_limit}` : ""} in queue
                    </p>
                  </div>

                  <button
                   type="button"
                   className="listing-session-button"
                   disabled={
                    requesting.includes(
                    `${session.tutor_listing_id}-${session.session_date}-${session.session_time}`)
                    || Boolean (pendingSession) || Boolean(getRequestProblem(session))
                   }
                   onClick={() => askConfirmation(
                    "Request tutoring session?",
                    "Your request will be sent to the tutor for approval.",
                    "Request Session",
                    () => handleRequest(session)
                   )}
                   > 
                   {getRequestProblem(session) ||
                    (requesting.includes( 
                      `${session.tutor_listing_id}-${session.session_date}-${session.session_time}` 
                    ) ? "Requesting..." : "Request")}
                   </button>
                </div>
              ))}
              </div>
            </section>
            <section className="detail-card detail-messaging">
              <MessagePage key={id} mode="student" embedded={true} listingMode={true} listingId={id} listingTitle={listing.title} tutorId={listing.tutorId} tutorName={listing.tutorName}/>
            </section>
          </>
        )}
      </div>
    {confirmationDialog}
    </main>
  );
}
export default ListingDetailsPage;
