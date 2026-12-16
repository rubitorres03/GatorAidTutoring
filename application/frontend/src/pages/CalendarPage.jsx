import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";
import "../stylesheet/CalendarPage.css";
import {
    getStudentAppointments,
    getTutorAppointments,
    hasSessionEnded,
} from "../services/appointmentService";

function dateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function formatTime(time) {
    if (!time) return "—";

    const [hours, minutes] = String(time).split(":").map(Number);

    if (!Number.isFinite(hours) || !Number.isFinite(minutes)) {
        return "—";
    }

    return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${
        hours >= 12 ? "PM" : "AM"
    }`;
}

function CalendarPage() {
    const [searchParams] = useSearchParams();
    const isTutor = searchParams.get("view") === "tutor";
    const dashboardPath = isTutor ? "/dashboard?view=tutor" : "/dashboard";
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [appointments, setAppointments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [version, setVersion] = useState(0);

    useEffect(() => {
        let active = true;

        setLoading(true);
        setError("");
        setAppointments([]);

        const loadAppointments = isTutor
            ? getTutorAppointments
            : getStudentAppointments;

        loadAppointments()
            .then((rows) => {
                if (!Array.isArray(rows)) {
                    throw new Error("Invalid appointment response.");
                }

                if (active) {
                    setAppointments(rows);
                    setError("");
                }
            })
            .catch(() => {
                if (active) {
                    setError(
                        "Unable to load your sessions. Please try again or log in."
                    );
                }
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [version, isTutor]);

    const activeAppointments = useMemo(
        () =>
            appointments
                .filter(
                    (appointment) =>
                        ["Requested", "Confirmed"].includes(
                            appointment.appointment_status
                        ) && !hasSessionEnded(appointment)
                )
                .sort((a, b) =>
                    `${a.appointment_date} ${a.appointment_time}`.localeCompare(
                        `${b.appointment_date} ${b.appointment_time}`
                    )
                ),
        [appointments]
    );

    const upcoming = useMemo(
        () => activeAppointments.filter(
            (appointment) => appointment.appointment_status === "Confirmed"
        ),
        [activeAppointments]
    );

    const appointmentsByDate = useMemo(() => {
        const grouped = {};

        upcoming.forEach((appointment) => {
            const key = String(appointment.appointment_date).slice(0, 10);
            (grouped[key] ??= []).push(appointment);
        });

        return grouped;
    }, [upcoming]);

    const selectedAppointments =
        appointmentsByDate[dateKey(selectedDate)] || [];

    const confirmedCount = upcoming.filter(
        (appointment) => appointment.appointment_status === "Confirmed"
    ).length;

    const pendingCount = activeAppointments.filter(
        (appointment) => appointment.appointment_status === "Requested"
    ).length;

    function refreshAppointments() {
        setLoading(true);
        setError("");
        setVersion((current) => current + 1);
    }

    function renderAppointment(appointment) {
        const confirmed = appointment.appointment_status === "Confirmed";

        return (
            <article
                className="student-calendar-session"
                key={appointment.appointment_id}
            >
                <div className="student-calendar-session-heading">
                    <h3>
                        {appointment.listing_title || "Tutoring Session"}
                    </h3>

                    <span
                        className={`student-calendar-status ${
                            confirmed ? "is-confirmed" : "is-pending"
                        }`}
                    >
                        {confirmed ? "Confirmed" : "In Queue"}
                    </span>
                </div>

                <p className="student-calendar-course">
                    {[
                        typeof appointment.course === "string"
                            ? appointment.course
                            : appointment.course?.code || appointment.course_code,
                        appointment.session_modality,
                        appointment.session_length
                            ? `${appointment.session_length} min`
                            : null,
                    ].filter(Boolean).join(" · ")}
                </p>

                <p>
                    {isTutor ? "Student" : "Tutor"}:{" "}
                    {(isTutor
                        ? appointment.student_name
                        : appointment.tutor_name) || "Not specified"}
                </p>

                <p>
                    {formatTime(appointment.appointment_time)}
                    {appointment.end_time
                        ? ` – ${formatTime(appointment.end_time)}`
                        : ` · ${appointment.session_length} minutes`}
                </p>
            </article>
        );
    }

    return (
        <main className="student-calendar-page">
            <header className="student-calendar-hero">
                <h1>My Calendar</h1>
                <p>Keep track of your upcoming tutoring sessions.</p>
            </header>

            <div className="student-calendar-content">
                <Link
                    to={dashboardPath}
                    className="student-calendar-back"
                >
                    ← Back to Dashboard
                </Link>

                <div className="student-calendar-summary">
                    <div>
                        <strong>{loading || error ? "—" : confirmedCount}</strong>
                        <span>Confirmed Sessions</span>
                    </div>

                    <div>
                        <strong>{loading || error ? "—" : pendingCount}</strong>
                        <span>Pending Requests</span>
                    </div>
                </div>

                {error && (
                    <div className="student-calendar-error" role="alert">
                        <p>{error}</p>
                        <button
                            type="button"
                            onClick={refreshAppointments}
                        >
                            Try Again
                        </button>
                        <Link to="/login">Log In</Link>
                    </div>
                )}

                <div className="student-calendar-grid">
                    <section className="student-calendar-panel">
                        <h2>Your Schedule</h2>

                        <Calendar
                            value={selectedDate}
                            onChange={setSelectedDate}
                            selectRange={false}
                            minDetail="month"
                            tileClassName={({ date, view }) => {
                                if (view !== "month" || error) return "";

                                return appointmentsByDate[dateKey(date)]?.length
                                    ? "has-session"
                                    : "";
                            }}
                            tileContent={({ date, view }) => {
                                if (view !== "month" || error) return null;

                                const sessions =
                                    appointmentsByDate[dateKey(date)] || [];

                                if (!sessions.length) return null;

                                return (
                                    <span className="student-calendar-marker">
                                        {sessions.length}{" "}
                                        {sessions.length === 1
                                            ? "session"
                                            : "sessions"}
                                    </span>
                                );
                            }}
                        />

                        <p className="student-calendar-legend">
                            <span /> Confirmed tutoring sessions
                        </p>
                    </section>

                    <section
                        className="student-calendar-panel"
                        aria-live="polite"
                    >
                        <h2>
                            {selectedDate.toLocaleDateString("en-US", {
                                weekday: "long",
                                month: "long",
                                day: "numeric",
                                year: "numeric",
                            })}
                        </h2>

                        {loading ? (
                            <p role="status">Loading your sessions...</p>
                        ) : error ? (
                            <p>Session information is unavailable.</p>
                        ) : selectedAppointments.length === 0 ? (
                            <div className="student-calendar-empty">
                                <h3>No upcoming sessions on this date</h3>
                                <p>
                                    {isTutor ? "Select another date to view your sessions." : "Select another date or find a tutor to schedule a new session."}
                                </p>

                                {!isTutor && <Link to="/listings">Find a Tutor</Link>}
                            </div>
                        ) : (
                            selectedAppointments.map(renderAppointment)
                        )}
                    </section>
                </div>

                <section className="student-calendar-panel student-calendar-upcoming">
                    <h2>All Upcoming Sessions</h2>

                    {loading ? (
                        <p role="status">Loading your sessions...</p>
                    ) : error ? (
                        <p>Session information is unavailable.</p>
                    ) : upcoming.length === 0 ? (
                        <p>You do not have any upcoming tutoring sessions.</p>
                    ) : (
                        upcoming.map((appointment) => {
                            const key = String(
                                appointment.appointment_date
                            ).slice(0, 10);

                            const [year, month, day] =
                                key.split("-").map(Number);

                            const date = new Date(year, month - 1, day);

                            return (
                                <div
                                    className="student-calendar-agenda-item"
                                    key={appointment.appointment_id}
                                >
                                    <button
                                        type="button"
                                        onClick={() => setSelectedDate(date)}
                                    >
                                        {date.toLocaleDateString("en-US", {
                                            month: "long",
                                            day: "numeric",
                                            year: "numeric",
                                        })}
                                    </button>

                                    {renderAppointment(appointment)}
                                </div>
                            );
                        })
                    )}
                </section>
            </div>
        </main>
    );
}

export default CalendarPage;
