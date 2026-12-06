import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    MyProfileCard,
    MySessionsCard,
    RecentMessagesCard,
    SessionCard,
    TutorApplicationCard,
} from "./DashboardParts";
import { useSessionActions } from "./useSessionActions";
import { cancelAppointment, getStudentAppointments } from "../services/appointmentService";
import { getMyTutorProfile } from "../services/profileService";

// Student side of the dashboard: the student's session requests and booked
// sessions with their status, cancelling, and rating a tutor after a
// completed session.
function StudentDashboard() {
    const [data, setData] = useState(null);
    const [loadError, setLoadError] = useState(false);
    const [version, setVersion] = useState(0);
    const { busyId, errors, run } = useSessionActions(() => setVersion((current) => current + 1));

    useEffect(() => {
        let active = true;

        // The tutor profile lookup is optional here: if it fails the sessions
        // still show, and the tutor application card is simply left out.
        const tutorProfileLookup = getMyTutorProfile().catch(() => undefined);

        Promise.all([getStudentAppointments(), tutorProfileLookup])
            .then(([appointments, tutorProfile]) => {
                if (active) {
                    setLoadError(false);
                    setData({ appointments, tutorProfile });
                }
            })
            .catch(() => {
                if (active) {
                    setLoadError(true);
                }
            });

        return () => {
            active = false;
        };
    }, [version]);

    if (loadError && !data) {
        return <p className="dashboard-loading" role="alert">We could not load your dashboard. Please refresh the page or log in again.</p>;
    }

    if (!data) {
        return <p className="dashboard-loading" role="status">Loading your dashboard...</p>;
    }

    const { appointments, tutorProfile } = data;
    const active = appointments.filter((row) => ["Requested", "Confirmed"].includes(row.appointment_status));
    // Most recent first
    const past = appointments.filter((row) => ["Completed", "Cancelled"].includes(row.appointment_status)).reverse();

    return (
        <section className="dashboard-section">
            <h2>My Dashboard</h2>

            <div className="dashboard-grid">
                <MySessionsCard
                    view="student"
                    upcoming={active.filter((row) => row.appointment_status === "Confirmed").length}
                    pending={active.filter((row) => row.appointment_status === "Requested").length}
                />
                <RecentMessagesCard view="student" />
                <MyProfileCard />
            </div>

            <div className="dashboard-panel">
                <h3>Requests & Upcoming Sessions</h3>
                {active.length === 0 ? (
                    <p className="dashboard-empty">
                        No requests or upcoming sessions. <Link to="/listings" className="dashboard-link">Find a tutor</Link>
                    </p>
                ) : (
                    <ul className="session-list">
                        {active.map((appointment) => {
                            const id = appointment.appointment_id;

                            return (
                                <SessionCard key={id} appointment={appointment} perspective="student" error={errors[id]}>
                                    <button
                                        type="button"
                                        className="session-action session-action--danger"
                                        onClick={() => run(id, cancelAppointment)}
                                        disabled={busyId === id}
                                    >
                                        {appointment.appointment_status === "Requested" ? "Cancel Request" : "Cancel Session"}
                                    </button>
                                </SessionCard>
                            );
                        })}
                    </ul>
                )}
            </div>

            <div className="dashboard-panel">
                <h3>Past Sessions</h3>
                {past.length === 0 ? (
                    <p className="dashboard-empty">No past sessions yet.</p>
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

            <div className="dashboard-bottom-grid">
                <div className="dashboard-card find-tutor-card">
                    <h3>Looking for tutoring help?</h3>
                    <p>Find a tutor who can help you succeed in your SFSU courses.</p>
                    <Link to="/listings" className="dashboard-button">
                        Find a Tutor
                    </Link>
                </div>

                {/* Each account has at most one Tutor Profile. `undefined` means the lookup failed, so the card is hidden. */}
                {tutorProfile === null && <TutorApplicationCard />}
            </div>
        </section>
    );
}

export default StudentDashboard;
