import { useEffect, useId, useRef } from "react";
import "../stylesheet/ActionConfirmation.css";

// Reusable confirmation dialog for important user actions.
export default function ActionConfirmation({
  action,
  onCancel,
  onConfirm
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (action && !dialog.open) {
      dialog.showModal();
    } else if (!action && dialog.open) {
      dialog.close();
    }
  }, [action]);

  return (
    <dialog
      ref={dialogRef}
      className="action-confirmation"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
    >
      <h2 id={titleId}>{action?.title}</h2>
      <p id={descriptionId}>{action?.message}</p>

      <div className="action-confirmation-buttons">
        <button
          type="button"
          className="action-confirmation-cancel"
          onClick={onCancel}
          autoFocus
        >
          Go Back
        </button>

        <button
          type="button"
          className="action-confirmation-submit"
          onClick={onConfirm}
          disabled={!action}
        >
          {action?.confirmLabel || "Confirm"}
        </button>
      </div>
    </dialog>
  );
}
