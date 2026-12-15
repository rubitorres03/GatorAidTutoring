import { useState } from "react";

// Runs a session action (accept, cancel, ...) for one card at a time.
// Tracks which card is busy and keeps each card's error message, then
// calls `reload` so the lists reflect the new status.
export function useSessionActions(reload) {
    const [busyId, setBusyId] = useState(null);
    const [errors, setErrors] = useState({});

    async function run(appointmentId, action) {
        setBusyId(appointmentId);
        setErrors((current) => ({ ...current, [appointmentId]: "" }));

        try {
            await action(appointmentId);
            reload();
        } catch (error) {
            setErrors((current) => ({ ...current, [appointmentId]: error.message || "Something went wrong." }));
        } finally {
            setBusyId(null);
        }
    }

    return { busyId, errors, run };
}
