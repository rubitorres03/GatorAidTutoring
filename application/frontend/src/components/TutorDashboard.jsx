import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AvailabilityManager from "./AvailabilityManager";
import {
    MyProfileCard,
    MySessionsCard,
    RecentMessagesCard,
    SessionCard,
    StatusBadge,
    TutorApplicationCard,
} from "./DashboardParts";
import { useSessionActions } from "./useSessionActions";
import {
    cancelAppointment,
    completeAppointment,
    confirmAppointment,
    declineAppointment,
    getTutorAppointments,
    hasSessionEnded,
} from "../services/appointmentService";
import { getMyListings } from "../services/listingService";
import { getMyTutorProfile } from "../services/profileService";
import { describeDates, rowToSlot } from "../utils/listingAvailability";
import { formatTime } from "../utils/formatDateTime";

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

    return (
        <section className="dashboard-section">
            <h2>My Dashboard</h2>

            <div className="dashboard-grid">
                <MySessionsCard
                    view="tutor"
                    upcoming={upcoming.length}
                    pending={requests.length}
                    showAddListing={Boolean(profile)}
                />
                <RecentMessagesCard view="tutor" />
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
                                    <li key={listing.tutor_listing_id} className="session-card">
                                        <div className="session-card-header">
                                            <h4>{listing.title}</h4>
                                            <StatusBadge status={listing.approval_status} />
                                        </div>
                                        <p className="session-meta">
                                            {listing.course ? `${listing.course.code} – ${listing.course.name}` : "Topic listing"}
                                            {` · ${listing.session_length} min · ${listing.session_modality}`}
                                        </p>
                                        <ul className="listing-schedule">
                                            {listing.availability.map((row) => (
                                                <li key={row.availability_id}>
                                                    {describeDates(rowToSlot(row))}, {formatTime(row.start_time)}–{formatTime(row.end_time)}
                                                </li>
                                            ))}
                                        </ul>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    <div className="dashboard-bottom-grid">
                        <div className="dashboard-card create-listing-card">
                            <h3>Create a tutoring session</h3>
                            <p>Create a listing and share your knowledge with other SFSU students.</p>

                            <Link to="/listings/new" className="dashboard-button">
                                Create Tutor Listing
                            </Link>
                        </div>
                    </div>

                    <AvailabilityManager />
                </>
            )}
        </section>
    );
}

export default TutorDashboard;
