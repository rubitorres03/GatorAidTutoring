import { useCallback, useState } from "react";

// State for an ErrorPopup. closeError keeps the same identity across renders
// so the pop-up's timer is not restarted every time the page re-renders.
export function useErrorPopup() {
    const [notice, setNotice] = useState(null);
    const showError = useCallback((message) => setNotice({ message }), []);
    const closeError = useCallback(() => setNotice(null), []);

    return { notice, showError, closeError };
}
