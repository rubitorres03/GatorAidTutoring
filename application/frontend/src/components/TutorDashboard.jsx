import Loading from "./Loading";
import { useEffect, useState, useId } from "react";
import { Link } from "react-router-dom";
import { useSessionActions } from "./useSessionActions";
import { getMyListings } from "../services/listingService";
import { getMyTutorProfile } from "../services/profileService";
import { describeDates, rowToSlot } from "../utils/listingAvailability";
import { formatTime } from "../utils/formatDateTime";
import ErrorPopup from "./ErrorPopup";
import { useErrorPopup } from "./useErrorPopup";
import { CreateListingCard, DashboardMessages, MyTutorProfileCard, MySessionsCard, SessionCard, StatusBadge, TutorApplicationCard,} from "./DashboardParts";
import { canCreateListings, listingBlockedMessage } from "../utils/listingAccess";
import { getTutorAppointments } from "../services/appointmentService";
import AvailabilityManager from "./AvailabilityManager";
import TutorSessionsPanel from "./TutorSessionsPanel";

// Tutor side of the dashboard: session requests to accept or decline,
// upcoming sessions to cancel or mark completed, and the tutor's listings.
function TutorDashboard() {
    const [data, setData] = useState(null);
    const [loadError, setLoadError] = useState(false);
    const [version, setVersion] = useState(0);
    // One pop-up for every failed action on this dashboard
    const { notice, showError, closeError } = useErrorPopup();
    const { busyId, run } = useSessionActions(() => setVersion((current) => current + 1), showError);

    useEffect(() => {
        let active = true;

        async function loadDashboard() {
            try {
                const profile = await getMyTutorProfile();
                const appointments = await getTutorAppointments();
                let listings = [];
                let listingsError = "";

                if (profile) {
                    try {
                        listings = await getMyListings();
                    } catch (error) {
                        listingsError = error.message || "Unable to load your listings.";
                    }
                }

                if (active) {
                    setLoadError(false);
                    setData({ profile, appointments, listings, listingsError });
                }
            } catch (error) {
                if (active) {
                    setLoadError(true);
                }
            }
        }

        loadDashboard();

        return () => {
            active = false;
        };
    }, [version]);

    if (loadError && !data) {
        return <p className="dashboard-loading" role="alert">We could not load your tutor dashboard. Please refresh the page or log in again.</p>;
    }

    if (!data) {
        return <Loading />;
    }

    const { profile, appointments, listings, listingsError } = data;
    const requests = appointments.filter((row) => row.appointment_status === "Requested");
    const upcoming = appointments.filter((row) => row.appointment_status === "Confirmed");
    const past = appointments.filter((row) => ["Completed", "Cancelled", "Rejected"].includes(row.appointment_status)).reverse();

    // Every create-listing link on the dashboard goes through this: a tutor
    // whose tutor profile is not Approved stays here and sees the red pop-up.
    function guardCreateListing(event) {
        if (canCreateListings(profile)) {
            return;
        }
        event.preventDefault();
        showError(listingBlockedMessage(profile?.approval_status));
    }

    return (
        <section className="dashboard-section">
            <ErrorPopup notice={notice} onClose={closeError} />

            {profile && (
                <div className="dashboard-action-grid">
                    <CreateListingCard onCreateListing={guardCreateListing} />
                </div>
            )}

            <h2>My Dashboard</h2>

            <div className="dashboard-grid">
                <MySessionsCard
                    view="tutor"
                    upcoming={upcoming.length}
                    pending={requests.length}
                    showAddListing={Boolean(profile)}
                    onCreateListing={guardCreateListing}
                />
                <MyTutorProfileCard />
            </div>

            {!profile ? (
                <div className="dashboard-bottom-grid">
                    <TutorApplicationCard />
                </div>
            ) : (
                <>
                    <TutorSessionsPanel
                        appointments={appointments}
                        busyId={busyId}
                        run={run}
                    />

                    <div className="dashboard-panel">
                        <div className="dashboard-panel-title">
                            <h3>My Listings</h3>
                            <Link to="/listings/new" onClick={guardCreateListing} className="dashboard-link">+ New listing</Link>
                        </div>
                        {listingsError && <p className="dashboard-empty" role="alert">{listingsError}</p>}
                        {!listingsError && listings.length === 0 && (
                            <p className="dashboard-empty">You haven't created any listings yet.</p>
                        )}
                        {!listingsError && listings.length > 0 && (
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

                    <AvailabilityManager onError={showError} />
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
    } else if (listing.topic_names) {
        course = listing.topic_names;
    }
    let statusLabel = listing.approval_status;
    if (statusLabel === "Approved") {
        statusLabel = "Posted";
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
                <StatusBadge status={listing.approval_status} label={statusLabel} reason={reason}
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
                {!Array.isArray(listing.availability) && <p className="session-meta">Schedule information is not available from the server.</p>}
                {Array.isArray(listing.availability) && availability.length === 0 && <p className="session-meta">No availability listed.</p>}
            </div>
            {reason && <div id={reasonId} className="session-reason" hidden={!reasonOpen}>
                <strong>Rejection Reason</strong><p>{reason}</p>
            </div>}
        </li>
    );
}

export default TutorDashboard;
