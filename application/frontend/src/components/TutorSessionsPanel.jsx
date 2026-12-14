import { SessionCard } from "./DashboardParts";
import { formatDate, formatTime } from "../utils/formatDateTime";
import {
    confirmAppointment,
    declineAppointment,
    cancelTutorSession,
    completeAppointment,
    hasSessionEnded,
} from "../services/appointmentService";

// Groups appointments belonging to the same tutoring session.
function groupSessions(appointments) {
    const groups = new Map();

    appointments.forEach((appointment) => {
        const key = appointment.tutor_listing_id == null
            ? `direct-${appointment.appointment_id}`
            : `${appointment.tutor_listing_id}-${appointment.appointment_date}-${appointment.appointment_time}`;

        if (!groups.has(key)) {
            groups.set(key, []);
        }

        groups.get(key).push(appointment);
    });

    return Array.from(groups, ([key, rows]) => ({
        key,
        rows,
    }));
}

function TutorSessionsPanel({ appointments, busyId, errors, run }) {
    const active = appointments.filter((row) =>
        ["Requested", "Confirmed"].includes(row.appointment_status)
    );

    const groups = groupSessions(active);

    return (
        <div className="dashboard-panel">
            <h3>My Tutoring Sessions</h3>

            {groups.length === 0 && (
                <p className="dashboard-empty">
                    No requests or upcoming sessions.
                </p>
            )}

            {groups.map(({ key, rows }) => {
                const session = rows[0];

                const hasConfirmed = rows.some(
                    (row) => row.appointment_status === "Confirmed"
                );

                const requestedCount = rows.filter(
                    (row) => row.appointment_status === "Requested"
                ).length;

                return (
                    <section className="tutor-session-group" key={key}>
                        <div className="tutor-session-group-header">
                            <h4>
                                {session.listing_title || "Direct session"}
                            </h4>

                            <p>
                                {formatDate(session.appointment_date)}
                                {" · "}
                                {formatTime(session.appointment_time)}
                                {" – "}
                                {formatTime(session.end_time)}
                            </p>

                            <p>
                                {rows.length} of 10 ·{" "}
                                {hasConfirmed ? 1 : 0} confirmed ·{" "}
                                {requestedCount} in queue
                            </p>
                        </div>

                        <ul className="session-list">
                            {rows.map((appointment) => {
                                const id = appointment.appointment_id;
                                const status = appointment.appointment_status;
                                const busy = busyId !== null;
                                const ended = hasSessionEnded(appointment);

                                return (
                                    <SessionCard
                                        key={id}
                                        appointment={appointment}
                                        perspective="tutor"
                                        error={errors[id]}
                                    >
                                        {status === "Requested" && (
                                            <>
                                                {!hasConfirmed && (
                                                    <button
                                                        type="button"
                                                        className="session-action session-action--primary"
                                                        onClick={() =>
                                                            run(id, confirmAppointment)
                                                        }
                                                        disabled={busy}
                                                    >
                                                        Accept
                                                    </button>
                                                )}

                                                <button
                                                    type="button"
                                                    className="session-action"
                                                    onClick={() =>
                                                        run(id, declineAppointment)
                                                    }
                                                    disabled={busy}
                                                >
                                                    Decline
                                                </button>
                                            </>
                                        )}

                                        {status === "Confirmed" && (
                                            <>
                                                <button
                                                    type="button"
                                                    className="session-action session-action--primary"
                                                    onClick={() =>
                                                        run(id, completeAppointment)
                                                    }
                                                    disabled={busy || !ended}
                                                >
                                                    Mark Completed
                                                </button>

                                                <button
                                                    type="button"
                                                    className="session-action session-action--danger"
                                                    onClick={() =>
                                                        run(id, cancelTutorSession)
                                                    }
                                                    disabled={busy}
                                                >
                                                    Cancel Entire Session
                                                </button>

                                                {!ended && (
                                                    <span className="session-hint">
                                                        Completion available after the session ends.
                                                    </span>
                                                )}
                                            </>
                                        )}
                                    </SessionCard>
                                );
                            })}
                        </ul>
                    </section>
                );
            })}
        </div>
    );
}

export default TutorSessionsPanel;