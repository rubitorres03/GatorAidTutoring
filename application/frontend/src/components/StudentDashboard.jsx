import useActionConfirmation from "./useActionConfirmation";
import Loading from "./Loading";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    DashboardMessages,
    FindTutorCard,
    MyStudentProfileCard,
    MySessionsCard,
    SessionCard,
    TutorApplicationCard,
} from "./DashboardParts";
import { useSessionActions } from "./useSessionActions";
import ErrorPopup from "./ErrorPopup";
import { useErrorPopup } from "./useErrorPopup";
import { cancelStudentAppointment, getStudentAppointments } from "../services/appointmentService";
import { getMyTutorProfile, getMyStatistics, getMyAccountProfile } from "../services/profileService";


// Student side of the dashboard: the student's session requests and booked
// sessions with their status, cancelling, and rating a tutor after a
// completed session.
function StudentDashboard() {
  const { askConfirmation, confirmationDialog } = useActionConfirmation();
    const [appointments, setAppointments] = useState(null); // null = not loaded yet
    const [loadError, setLoadError] = useState(false);
    const [gameStats, setGameStats] = useState(null);
    // undefined until the lookup answers, and kept undefined if it fails, so
    // the tutor application card is simply left out.
    const [tutorProfile, setTutorProfile] = useState(undefined);
    const [accountProfile, setAccountProfile] = useState(null);
    const [version, setVersion] = useState(0);
    const { notice, showError, closeError } = useErrorPopup();
    const { busyId, run } = useSessionActions(() => setVersion((current) => current + 1), showError);

    // The sessions and the tutor profile load separately, so a failure in one
    // never hides the other. After a reload fails, the sessions already shown
    // stay on screen.
    useEffect(() => {
        let active = true;

        getMyAccountProfile()
            .then((profile) => {
                if (!active || !profile) return;

            setAccountProfile(profile);

            getMyStatistics(profile.account_id)
                .then((stats) => {
                    if (active) setGameStats(stats);
                })
                .catch((error) => {
                    console.error("Statistics error:", error);
                });
             })
            .catch((error) => {
                console.error("Account profile error:", error);
        });

        getStudentAppointments()
            .then((rows) => {
                if (active) {
                    setLoadError(false);
                    setAppointments(rows);
                }
            })
            .catch(() => {
                if (active) {
                    setLoadError(true);
                }
            });

        getMyTutorProfile()
            .then((profile) => {
                if (active) {
                    setTutorProfile(profile);
                }
            })
            .catch(() => {});

        return () => {
            active = false;
        };

        
    }, [version]);

    const loaded = appointments !== null;
    const active = loaded ? appointments.filter((row) => ["Requested", "Confirmed"].includes(row.appointment_status)) : [];
    // Most recent first
    const past = loaded ? appointments.filter((row) => ["Completed", "Cancelled"].includes(row.appointment_status)).reverse() : [];

    // Shown inside each session box until the sessions arrive, so the boxes
    // are always on the page
    const sessionsNotLoaded = loadError ? (
        <p className="dashboard-empty" role="alert">
            We could not load your appointments. Please refresh the page or log in again.
        </p>
    ) : (
        <Loading small />
    );

    return (
        <section className="dashboard-section">
            <ErrorPopup notice={notice} onClose={closeError} />

            <div className="dashboard-action-grid">
                <FindTutorCard />

                {/* Each account has at most one Tutor Profile. `undefined` means the lookup failed, so the card is hidden. */}
                {tutorProfile === null && <TutorApplicationCard />}
            </div>

            <h2>My Dashboard</h2>

            <div className="dashboard-grid">
                <MySessionsCard
                    view="student"
                    upcoming={loaded ? active.filter((row) => row.appointment_status === "Confirmed").length : "–"}
                    pending={loaded ? active.filter((row) => row.appointment_status === "Requested").length : "–"}
                />
                <MyStudentProfileCard
                    timeLevel={gameStats?.time_lvl ?? 0}
                    sessionLevel={gameStats?.session_lvl ?? 0}
                    totalHours={gameStats?.num_hour ?? 0}
                    totalSessions={gameStats?.num_sessions ?? 0}
                />
            </div>

            <div className="dashboard-panel">
                <h3>Requests & Upcoming Appointments</h3>
                {!loaded ? (
                    sessionsNotLoaded
                ) : active.length === 0 ? (
                    <p className="dashboard-empty">
                        No requests or upcoming appointments. <Link to="/listings" className="dashboard-link">Find a tutor</Link>
                    </p>
                ) : (
                    <ul className="session-list">
                        {active.map((appointment) => {
                            const id = appointment.appointment_id;

                            return (
                                <SessionCard key={id} appointment={appointment} perspective="student">
                                    <button
                                        type="button"
                                        className="session-action session-action--danger"
                                        onClick={() => askConfirmation(
      appointment.appointment_status === "Requested"
        ? "Cancel request?" : "Cancel appointment?",
      "Are you sure you want to cancel this tutoring appointment or request?",
      "Confirm Cancellation",
      () => run(id, cancelStudentAppointment)
    )}
                                        disabled={busyId !== null}
                                    >
                                        {appointment.appointment_status === "Requested" ? "Cancel Request" : "Cancel Appointment"}
                                    </button>
                                </SessionCard>
                            );
                        })}
                    </ul>
                )}
            </div>

            <div className="dashboard-panel">
                <h3>Past Appointments</h3>
                {!loaded ? (
                    sessionsNotLoaded
                ) : past.length === 0 ? (
                    <p className="dashboard-empty">No past appointments yet.</p>
                ) : (
                    <ul className="session-list">
                        {past.map((appointment) => (
                            <SessionCard key={appointment.appointment_id} appointment={appointment} perspective="student">
                                {appointment.appointment_status === "Completed" &&
                                    (appointment.has_review ? (
                                        <span className="session-hint">Review submitted</span>
                                    ) : (
                                        <Link
                                            to={`/sessions/${appointment.appointment_id}/rate`}
                                            className="session-action session-action--primary"
                                        >
                                            Rate Tutor
                                        </Link>
                                    ))}
                            </SessionCard>
                        ))}
                    </ul>
                )}
            </div>

            <DashboardMessages view="student" />
        {confirmationDialog}
    </section>
    );
}

export default StudentDashboard;
