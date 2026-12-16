import { useState } from "react";

// Runs a session action (accept, cancel, ...) for one card at a time.
// Tracks which card is busy, passes a failure's message to `onError` (the
// dashboard's error pop-up), then calls `reload` so the lists reflect the
// new status.
export function useSessionActions(reload, onError) {
    const [busyId, setBusyId] = useState(null);

    async function run(appointmentId, action) {
        setBusyId(appointmentId);

        try {
            await action(appointmentId);
            reload();
        } catch (error) {
            onError(error.message || "Something went wrong.");
        } finally {
            setBusyId(null);
        }
    }

    return { busyId, run };
}
