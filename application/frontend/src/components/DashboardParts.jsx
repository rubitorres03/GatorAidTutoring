import { Link } from "react-router-dom";
import MessagePage from "../pages/MessagePage";
import { formatDate, formatTime } from "../utils/formatDateTime";

// Small pieces shared by the student and tutor dashboards.

// Colored label for an appointment or approval status. The color always
// follows `status`; `label` replaces the text shown, when given.
export function StatusBadge({ status, label = status }) {
    return <span className={`status-badge status-badge--${status.toLowerCase()}`}>{label}</span>;
}

// One tutoring session. `perspective` decides whose name is shown:
// tutors see the student (linked to their profile), students see the tutor.
// `children` are the action buttons.
export function SessionCard({ appointment, perspective, error, children }) {
    const isTutorView = perspective === "tutor";
    const errorId = `session-${appointment.appointment_id}-error`;
    const status = appointment.appointment_status;
    // A student's request waits in the tutor's queue until the tutor confirms it
    const statusLabel = !isTutorView && status === "Requested" ? "In queue" : status;

    return (
        <li className="session-card" aria-describedby={error ? errorId : undefined}>
            <div className="session-card-header">
                <h4>
                    {isTutorView ? (
                        <Link to={`/students/${appointment.student_account_id}`}>{appointment.student_name}</Link>
                    ) : (
                        appointment.tutor_name
                    )}
                </h4>
                <StatusBadge status={status} label={statusLabel} />
            </div>

            <p className="session-meta">
                {appointment.listing_title || "Direct session"}
                {appointment.course && ` · ${appointment.course.code}`}
            </p>
            <p className="session-meta">
                {formatDate(appointment.appointment_date)} · {formatTime(appointment.appointment_time)}–
                {formatTime(appointment.end_time)} · {appointment.session_length} min
            </p>

            {children && <div className="session-actions">{children}</div>}
            {error && <p id={errorId} className="session-error" role="alert">{error}</p>}
        </li>
    );
}

// Summary counts at the top of each dashboard
export function MySessionsCard({ view, upcoming, pending, showAddListing }) {
    return (
        <div className="dashboard-card">
            <div className="dashboard-card-title">
                <h3>My Sessions</h3>
                {showAddListing && (
                    <Link
                        to="/listings/new"
                        className="add-session-link"
                        aria-label="Create tutor listing"
                        title="Create tutor listing">
                    </Link>
                )}
            </div>

            <div className="session-info">
                <div className="session-stat">
                    <span className="session-count">{upcoming}</span>
                    <span className="session-label">Upcoming Sessions</span>
                </div>

                <div className="session-stat">
                    <span className="session-count">{pending}</span>
                    <span className="session-label">
                        {view === "student" ? "Pending Requests" : "Pending Student Requests"}
                    </span>
                </div>
            </div>

            <p>Your tutoring sessions are listed below.</p>
            <Link to="/calendarpage" className="dashboard-link">View My Calendar</Link>
        </div>
    );
}

// Messages shown inside the dashboard. The student view writes to tutors,
// the tutor view reads and answers students.
export function DashboardMessages({ view }) {
    return (
        <section className="dashboard-card dashboard-messages">
            <MessagePage key={view} mode={view} embedded={true} />
        </section>
    );
}

export function MyProfileCard() {
    return (
        <div className="dashboard-card profile-card">
            <div className="profile-card-heading">
                <h3>My Profile</h3>
            </div>

            <p>Manage your personal and academic information.</p>

            <Link to="/profile" className="manage-profile-button">
                <span>Manage Profile</span>
                <span aria-hidden="true">→</span>
            </Link>
        </div>
    );
}

export function FindTutorCard() {
    return (
        <div className="dashboard-card find-tutor-card">
            <h3>Looking for tutoring help?</h3>
            <p>Find a tutor who can help you succeed in your SFSU courses.</p>

            <Link to="/listings" className="dashboard-button">
                Find a Tutor
            </Link>
        </div>
    );
}

export function CreateListingCard() {
    return (
        <div className="dashboard-card create-listing-card">
            <h3>Create a tutoring session</h3>
            <p>Create a listing and share your knowledge with other SFSU students.</p>

            <Link to="/listings/new" className="dashboard-button">
                Create Tutor Listing
            </Link>
        </div>
    );
}

// Purple call to action for students without a Tutor Profile
export function TutorApplicationCard() {
    return (
        <div className="dashboard-card tutor-application-card">
            <h3>Want to become a tutor?</h3>
            <p>Apply for a tutor profile and share your knowledge with other SFSU students.</p>

            <Link to="/profile/tutor/create" className="dashboard-button">
                Apply to Become a Tutor
            </Link>
        </div>
    );
}
