import { useState } from "react";
import ActionConfirmation from "./ActionConfirmation";

export default function useActionConfirmation() {
  const [action, setAction] = useState(null);

  function askConfirmation(title, message, confirmLabel, callback) {
    setAction({ title, message, confirmLabel, callback });
  }

  function confirmAction() {
    if (!action) return;
    const callback = action.callback;
    setAction(null);
    callback();
  }

  const confirmationDialog = (
    <ActionConfirmation
      action={action}
      onCancel={() => setAction(null)}
      onConfirm={confirmAction}
    />
  );

  return { askConfirmation, confirmationDialog };
}
