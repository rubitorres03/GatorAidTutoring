import useActionConfirmation from "./useActionConfirmation";
import { SessionCard } from "./DashboardParts";
import { formatDate, formatTime } from "../utils/formatDateTime";
import { confirmAppointment, declineAppointment, cancelTutorSession, completeAppointment, hasSessionEnded } from "../services/appointmentService";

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
  const { askConfirmation, confirmationDialog } = useActionConfirmation();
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

            <div className="tutor-session-groups">
                {groups.map(({ key, rows }) => {
                    const session = rows[0];

                    const confirmed = rows.find(
                        (row) => row.appointment_status === "Confirmed"
                    );

                    const hasConfirmed = Boolean(confirmed);

                    const requested = rows.filter(
                        (row) => row.appointment_status === "Requested"
                    );
                    const requestedCount = requested.length;

                    return (
                        <section className="tutor-session-group" key={key}>
                            <div className="tutor-session-group-header tutor-session-header-layout">
                                <div>
                                    <h4>
                                        {session.listing_title || "Direct session"}
                                    </h4>

                                    <p>
                                        {session.course && `${session.course.code} · `}
                                        {session.session_length} min
                                    </p>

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
                                {hasConfirmed && (
                                    <button type="button" className="session-action session-action--danger" onClick={() => askConfirmation(
      "Cancel tutoring session?",
      "Are you sure you want to cancel this confirmed session?",
      "Cancel Session",
      () => run(confirmed.appointment_id, cancelTutorSession)
    )} disabled={busyId !== null}>
                                        Cancel Session
                                    </button>
                                )}
                            </div>

                            <div className="tutor-session-section-heading">
                                <h5>Confirmed Student</h5>
                                <span className="session-hint">{hasConfirmed && "1 of 1 spot filled"}{!hasConfirmed && "Spot available"}</span>
                            </div>
                            {hasConfirmed && (
                                <ul className="session-list">
                                    <SessionCard appointment={confirmed} perspective="tutor" compact={true} error={errors[confirmed.appointment_id]}>
                                        <button type="button" className="session-action session-action--primary" onClick={() => askConfirmation(
      "Complete tutoring session?",
      "Confirm that this tutoring session has been completed.",
      "Mark Completed",
      () => run(confirmed.appointment_id, completeAppointment)
    )} disabled={busyId !== null || !hasSessionEnded(confirmed)}>
                                            Mark Completed
                                        </button>
                                        {!hasSessionEnded(confirmed) && (
                                            <span className="session-hint">Completion available after the session ends.</span>
                                        )}
                                    </SessionCard>
                                </ul>
                            )}
                            {!hasConfirmed && <p className="session-hint">No student confirmed yet.</p>}

                            <div className="tutor-session-section-heading tutor-session-queue-heading">
                                <h5>Waiting Queue</h5>
                                <span className="session-hint">{requestedCount} waiting</span>
                            </div>
                            {hasConfirmed && requestedCount > 0 && (
                                <p className="session-hint">The session is currently full. Another student is already confirmed.</p>
                            )}
                            {requestedCount === 0 && <p className="session-hint">No students waiting.</p>}
                            <ul className="session-list">
                                {requested.map((appointment) => {
                                    const id = appointment.appointment_id;
                                    const busy = busyId !== null;

                                    return (
                                        <SessionCard key={id} appointment={appointment} perspective="tutor" compact={true} error={errors[id]}>
                                            <button type="button" className="session-action session-action--primary" onClick={() => askConfirmation(
      "Accept appointment?",
      "Confirm this student's request for the tutoring session?",
      "Accept Appointment",
      () => run(id, confirmAppointment)
    )} disabled={busy || hasConfirmed}>
                                                Accept
                                            </button>
                                            <button type="button" className="session-action" onClick={() => askConfirmation(
      "Decline appointment?",
      "Are you sure you want to decline this student's request?",
      "Decline Appointment",
      () => run(id, declineAppointment)
    )} disabled={busy}>
                                                Decline
                                            </button>
                                        </SessionCard>
                                    );
                                })}
                            </ul>
                        </section>
                    );
                })}
            </div>
        {confirmationDialog}
    </div>
    );
}

export default TutorSessionsPanel;