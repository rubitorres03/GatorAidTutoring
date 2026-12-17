import { Link } from "react-router-dom";
import MessagePage from "../pages/MessagePage";
import { formatDate, formatTime } from "../utils/formatDateTime";

// Small pieces shared by the student and tutor dashboards.

// Colored label for an appointment or approval status. The color always
// follows `status`; `label` replaces the text shown, when given.

import level0 from "../assets/badges/level0.png";

import time01 from "../assets/badges/01t.png";
import time02 from "../assets/badges/02t.png";
import time03 from "../assets/badges/03t.png";
import time04 from "../assets/badges/04t.png";
import time05 from "../assets/badges/05t.png";
import time06 from "../assets/badges/06t.png";

import session01 from "../assets/badges/session01.png";
import session02 from "../assets/badges/session02.png";
import session03 from "../assets/badges/session03.png";
import session04 from "../assets/badges/session04.png";
import session05 from "../assets/badges/session05.png";
import session06 from "../assets/badges/session06.png";

const getLevelImage = (level, attr) => {
    
    const timeLevels = [
        level0,
        time01,
        time02,
        time03,
        time04,
        time05,
        time06
    ];

    const sessionLevels = [
        level0,
        session01,
        session02,
        session03,
        session04,
        session05,
        session06
    ];

    const numericLevel = Number(level);

    if (!Number.isInteger(numericLevel) || numericLevel < 0 || numericLevel > 6) {
        return level0;
    }

    if (attr.toLowerCase() === "session") {
        return sessionLevels[numericLevel];
    }

    if (attr.toLowerCase() === "time") {
        return timeLevels[numericLevel];
    }

    return level0;
};


export function StatusBadge({ status, label = status, reason, expanded = false, onToggle, reasonId }) {
    const className = `status-badge status-badge--${status.toLowerCase()}`;

    if (reason && onToggle) {
        return (
            <button type="button" className={`${className} status-badge-toggle`} aria-expanded={expanded} aria-controls={reasonId} onClick={onToggle}>
                {label}<span className="status-chevron" aria-hidden="true" />
            </button>
        );
    }

    return <span className={className}>{label}</span>;
}

export function SessionCard({ appointment, perspective, error, children, compact = false }) {
    const isTutorView = perspective === "tutor";
    const errorId = `session-${appointment.appointment_id}-error`;
    const status = appointment.appointment_status;
    let statusLabel = status;
    let person = appointment.tutor_name;
    let personLabel = "Tutor";
    let descriptionId;
    let title = appointment.listing_title || (isTutorView ? "Direct session" : "Direct appointment");

    if (isTutorView) {
        person = appointment.student_name;
        personLabel = "Student";
    }
    if (compact && isTutorView) {
        title = person;
    }
    if (!isTutorView && status === "Requested") {
        statusLabel = "In queue";
    }
    if (error) {
        descriptionId = errorId;
    }

    return (
        <li className="session-card" aria-describedby={descriptionId}>
            <div className="session-card-header">
                <h4>{title}</h4>
                <StatusBadge status={status} label={statusLabel} />
            </div>
            {!compact && (
                <>
                    <div className="session-summary-row">
                        <p className="session-meta">
                            {appointment.course && `${appointment.course.code} · `}
                            {appointment.session_modality && `${appointment.session_modality} · `}
                            {appointment.session_length} min
                        </p>
                        <p className="session-meta">
                            {personLabel}: {person}
                        </p>
                    </div>
                    <div className="session-date-row">
                        <span>{formatDate(appointment.appointment_date)}</span>
                        <span>{formatTime(appointment.appointment_time)}{formatTime(appointment.end_time)}</span>
                    </div>
                </>
            )}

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
                <h3>{view === "student" ? "My Appointments" : "My Sessions"}</h3>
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
                    <span className="session-label">{view === "student" ? "Upcoming Appointments" : "Upcoming Sessions"}</span>
                </div>

                <div className="session-stat">
                    <span className="session-count">{pending}</span>
                    <span className="session-label">
                        {view === "student" ? "Pending Requests" : "Pending Student Requests"}
                    </span>
                </div>
            </div>

            <p>{view === "student" ? "Your tutoring appointments are listed below." : "Your tutoring sessions are listed below."}</p>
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

export function MyStudentProfileCard({ timeLevel, sessionLevel, totalHours, totalSessions }) {
    return (
        <div className="dashboard-card profile-card">
            <div className="profile-card-heading">
                <h3>My Profile</h3>
            </div>

            <div className="profile-level-images">
                <div className="profile-level-item">
                    <div className="profile-row-1"> 
                        <p>Time Level: {timeLevel} </p>
                        <p>Session Level: {sessionLevel}</p> 
                    </div>
                    <div className="profile-row-2"> 
                        <p>Hours in Tutoring: {totalHours} </p> 
                        <p>Sessions Completed: {totalSessions}</p> 
                    </div>
                    <div className="profile-image-row">
                        <img
                            src={getLevelImage(timeLevel, "time")}
                            alt={`${timeLevel} time badge`}
                        />
                    
                    
                        <img
                            src={getLevelImage(sessionLevel, "session")}
                            alt={`${sessionLevel} session badge`}
                        />
                    </div>
                </div>
            </div>



            <Link to="/profile" className="manage-profile-button">
                <span>Manage Profile</span>
                <span aria-hidden="true">→</span>
            </Link>
        </div>
   );
}

export function MyTutorProfileCard() {
    return (
        <div className="dashboard-card profile-card">
            <div className="profile-card-heading">
                <h3>My Profile</h3>
            </div>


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
            <h3>Need tutoring?</h3>
            <p>Explore tutoring listings and find academic support for your SFSU courses.</p>

            <Link to="/listings" className="dashboard-button">
                Explore Listings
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
