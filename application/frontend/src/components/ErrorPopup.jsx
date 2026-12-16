import { useEffect } from "react";
import "../stylesheet/ErrorPopup.css";

// Red pop-up at the top of the window for an error caused by something the
// user just clicked. It closes by itself after a few seconds or with its ×
// button. Pair it with useErrorPopup, which supplies `notice` and `onClose`.
// `notice` is a new object on each error, so a repeated error restarts the timer.
export default function ErrorPopup({ notice, onClose }) {
    useEffect(() => {
        if (!notice) {
            return undefined;
        }
        const timer = setTimeout(onClose, 6000);
        return () => clearTimeout(timer);
    }, [notice, onClose]);

    if (!notice) {
        return null;
    }

    return (
        <div className="error-popup" role="alert">
            <p>{notice.message}</p>
            <button type="button" className="error-popup-close" onClick={onClose} aria-label="Close message">
                ×
            </button>
        </div>
    );
}
