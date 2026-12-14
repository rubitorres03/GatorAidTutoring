import { useEffect, useState, useId } from "react";
import { Link } from "react-router-dom";
import { useSessionActions } from "./useSessionActions";
import { getMyListings } from "../services/listingService";
import { getMyTutorProfile } from "../services/profileService";
import { describeDates, rowToSlot } from "../utils/listingAvailability";
import { formatTime } from "../utils/formatDateTime";
import { CreateListingCard, DashboardMessages, MyProfileCard, MySessionsCard, SessionCard, StatusBadge, TutorApplicationCard,} from "./DashboardParts";
import { cancelAppointment, completeAppointment, confirmAppointment, declineAppointment, getTutorAppointments, hasSessionEnded } from "../services/appointmentService";
import AvailabilityManager from "./AvailabilityManager";

// Tutor side of the dashboard: session requests to accept or decline,
// upcoming sessions to cancel or mark completed, and the tutor's listings.
function TutorDashboard() {
    const [data, setData] = useState(null);
    const [loadError, setLoadError] = useState(false);
    const [version, setVersion] = useState(0);
    const { busyId, errors, run } = useSessionActions(() => setVersion((current) => current + 1));

    useEffect(() => {
        let active = true;

        Promise.all([getMyTutorProfile(), getTutorAppointments(), getMyListings()])
            .then(([profile, appointments, listings]) => {
                if (active) {
                    setLoadError(false);
                    setData({ profile, appointments, listings });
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
        return <p className="dashboard-loading" role="alert">We could not load your tutor dashboard. Please refresh the page or log in again.</p>;
    }

    if (!data) {
        return <p className="dashboard-loading" role="status">Loading your tutor dashboard...</p>;
    }

    const { profile, appointments, listings } = data;
    const requests = appointments.filter((row) => row.appointment_status === "Requested");
    const upcoming = appointments.filter((row) => row.appointment_status === "Confirmed");
    const past = appointments.filter((row) => ["Completed", "Cancelled", "Rejected"].includes(row.appointment_status)).reverse();

    return (
        <section className="dashboard-section">
            {profile && (
                <div className="dashboard-action-grid">
                    <CreateListingCard />
                </div>
            )}

            <h2>My Dashboard</h2>

            <div className="dashboard-grid">
                <MySessionsCard
                    view="tutor"
                    upcoming={upcoming.length}
                    pending={requests.length}
                    showAddListing={Boolean(profile)}
                />
                <MyProfileCard />
            </div>

            {!profile ? (
                <div className="dashboard-bottom-grid">
                    <TutorApplicationCard />
                </div>
            ) : (
                <>
                    <div className="dashboard-panel">
                        <h3>Session Requests</h3>
                        {requests.length === 0 ? (
                            <p className="dashboard-empty">No new session requests.</p>
                        ) : (
                            <ul className="session-list">
                                {requests.map((appointment) => {
                                    const id = appointment.appointment_id;
                                    const busy = busyId === id;

                                    return (
                                        <SessionCard key={id} appointment={appointment} perspective="tutor" error={errors[id]}>
                                            <button
                                                type="button"
                                                className="session-action session-action--primary"
                                                onClick={() => run(id, confirmAppointment)}
                                                disabled={busy}
                                            >
                                                Accept
                                            </button>
                                            <button
                                                type="button"
                                                className="session-action"
                                                onClick={() => run(id, declineAppointment)}
                                                disabled={busy}
                                            >
                                                Decline
                                            </button>
                                        </SessionCard>
                                    );
                                })}
                            </ul>
                        )}
                    </div>

                    <div className="dashboard-panel">
                        <h3>Upcoming Sessions</h3>
                        {upcoming.length === 0 ? (
                            <p className="dashboard-empty">No confirmed sessions.</p>
                        ) : (
                            <ul className="session-list">
                                {upcoming.map((appointment) => {
                                    const id = appointment.appointment_id;
                                    const busy = busyId === id;
                                    const ended = hasSessionEnded(appointment);
                                    const hintId = `session-${id}-complete-hint`;

                                    return (
                                        <SessionCard key={id} appointment={appointment} perspective="tutor" error={errors[id]}>
                                            <button
                                                type="button"
                                                className="session-action session-action--primary"
                                                onClick={() => run(id, completeAppointment)}
                                                disabled={busy || !ended}
                                                aria-describedby={ended ? undefined : hintId}
                                            >
                                                Mark Completed
                                            </button>
                                            <button
                                                type="button"
                                                className="session-action session-action--danger"
                                                onClick={() => run(id, cancelAppointment)}
                                                disabled={busy}
                                            >
                                                Cancel Session
                                            </button>
                                            {!ended && (
                                                <span id={hintId} className="session-hint">
                                                    Available after the session ends
                                                </span>
                                            )}
                                        </SessionCard>
                                    );
                                })}
                            </ul>
                        )}
                    </div>

                    <div className="dashboard-panel">
                        <div className="dashboard-panel-title">
                            <h3>My Listings</h3>
                            <Link to="/listings/new" className="dashboard-link">+ New listing</Link>
                        </div>
                        {listings.length === 0 ? (
                            <p className="dashboard-empty">You haven't created any listings yet.</p>
                        ) : (
                            <ul className="session-list">
                                {listings.map((listing) => (
                                    <ListingCard key={listing.tutor_listing_id} listing={listing} />
                                ))}
                            </ul>
                        )}
                    </div>

                    <div className="dashboard-panel">
                        <h3>Past Sessions</h3>
                        {past.length === 0 && <p className="dashboard-empty">No past sessions yet.</p>}
                        {past.length > 0 && (
                            <ul className="session-list">
                                {past.map((appointment) => (
                                    <SessionCard key={appointment.appointment_id} appointment={appointment} perspective="tutor" />
                                ))}
                            </ul>
                        )}
                    </div>

                    <DashboardMessages view="tutor" />

                    <AvailabilityManager />
                </>
            )}
        </section>
    );
}

function ListingCard({ listing }) {
    const [reasonOpen, setReasonOpen] = useState(false);
    const [scheduleOpen, setScheduleOpen] = useState(false);
    const reasonId = useId();
    const scheduleId = useId();
    const availability = listing.availability || [];
    let course = "Topic listing";
    let reason = "";
    let schedule = availability.slice(0, 1);
    let scheduleLabel = `+${availability.length - 1} more`;

    if (listing.course) {
        course = `${listing.course.code} – ${listing.course.name}`;
    }
    if (listing.approval_status === "Rejected") {
        reason = listing.rejection_reason;
    }
    if (scheduleOpen) {
        schedule = availability;
        scheduleLabel = "Show less";
    }

    return (
        <li className="session-card">
            <div className="session-card-header">
                <h4>{listing.title}</h4>
                <StatusBadge status={listing.approval_status} reason={reason}
                    expanded={reasonOpen} onToggle={() => setReasonOpen(!reasonOpen)} reasonId={reasonId} />
            </div>
            <p className="session-meta">{course} · {listing.session_modality} · {listing.session_length} min</p>
            <div className="listing-schedule-compact" id={scheduleId}>
                {schedule.map((row, index) => (
                    <div className="session-date-row" key={row.availability_id || index}>
                        <span>{describeDates(rowToSlot(row))}</span>
                        <span>{formatTime(row.start_time)}–{formatTime(row.end_time)}</span>
                        {index === 0 && availability.length > 1 && (
                            <button type="button" className="listing-schedule-toggle"
                                aria-expanded={scheduleOpen} aria-controls={scheduleId}
                                onClick={() => setScheduleOpen(!scheduleOpen)}>
                                {scheduleLabel}<span className="status-chevron" aria-hidden="true" />
                            </button>
                        )}
                    </div>
                ))}
                {availability.length === 0 && <p className="session-meta">No availability listed.</p>}
            </div>
            {reason && <div id={reasonId} className="session-reason" hidden={!reasonOpen}>
                <strong>Rejection Reason</strong><p>{reason}</p>
            </div>}
        </li>
    );
}

export default TutorDashboard;
