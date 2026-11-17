import { Link } from "react-router-dom";
import { formatDate, formatTime } from "../utils/formatDateTime";
import { setCurrentAccountId } from "../services/currentAccount";

// Small pieces shared by the student and tutor dashboards.

// Colored label for an appointment or approval status
export function StatusBadge({ status }) {
    return <span className={`status-badge status-badge--${status.toLowerCase()}`}>{status}</span>;
}

// One tutoring session. `perspective` decides whose name is shown:
// tutors see the student (linked to their profile, FR 15.1), students see the tutor.
// `children` are the action buttons.
export function SessionCard({ appointment, perspective, error, children }) {
    const isTutorView = perspective === "tutor";
    const errorId = `session-${appointment.appointment_id}-error`;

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
                <StatusBadge status={appointment.appointment_status} />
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
                <p>Upcoming Sessions: {upcoming}</p>
                <p>{view === "student" ? "Pending requests" : "Pending student requests"}: {pending}</p>
            </div>

            <p>Your tutoring sessions are listed below.</p>
        </div>
    );
}

// Messaging is out of scope for now, so this card is unchanged
export function RecentMessagesCard({ view }) {
    return (
        <div className="dashboard-card">
            <h3>Recent Messages</h3>

            <p>No new messages.</p>
            <Link
                to={view === "student" ? "/messages/new/1" : "/messages/reply/1"}
                className="dashboard-link"
            >
                {view === "student" ? "Send a Message" : "View Message Inbox"}
            </Link>
        </div>
    );
}

export function MyProfileCard() {
    return (
        <div className="dashboard-card profile-card">
            <h3>My Profile</h3>
            <p>View and edit your student information.</p>

            <Link to="/profile" className="dashboard-link">
                View My Profile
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

// The accounts the demo switcher offers (ids from mockdata.sql)
const DEMO_ACCOUNTS = [
    { id: 2, label: "Maya Chen: tutor with requests" },
    { id: 3, label: "Daniel Ortiz: tutor who also books sessions" },
    { id: 7, label: "Sam Nguyen: student" },
    { id: 10, label: "Morgan Lee: student, no tutor profile" },
];

// Lets testers switch accounts until there is a real login.
// Remove together with services/currentAccount.js.
export function DemoAccountSwitcher({ accountId }) {
    return (
        <div className="dashboard-demo-switcher">
            <label htmlFor="demo-account">Demo: viewing as</label>
            <select
                id="demo-account"
                value={accountId}
                onChange={(event) => setCurrentAccountId(Number(event.target.value))}
            >
                {DEMO_ACCOUNTS.map((account) => (
                    <option key={account.id} value={account.id}>{account.label}</option>
                ))}
            </select>
        </div>
    );
}
