import { useEffect, useId, useRef, useState } from "react";
import "../stylesheet/MultiSelectDropdown.css";

// A dropdown where you can pick one or more items.
// - Click the button (or press Enter/Space) to open the list of checkboxes.
// - Escape, clicking outside, or tabbing away closes it.
// - Chosen items appear as chips under the button; × removes one.
//
// items:    [{ id, label, group? }]  (items with a `group` are shown under a heading)
// selected: array of ids
// onToggle: (id) => void            adds the id if missing, removes it if present
// labelId:  id of the visible field label, so screen readers announce it
function MultiSelectDropdown({ items, selected, onToggle, labelId, placeholder = "Select...", describedBy, invalid }) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);
  const buttonRef = useRef(null);
  const baseId = useId();
  const buttonId = `${baseId}-button`;
  const panelId = `${baseId}-panel`;

  // Close when clicking anywhere outside the dropdown
  useEffect(() => {
    if (!open) {
      return undefined;
    }

    function handleClick(event) {
      if (!wrapperRef.current?.contains(event.target)) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  function handleKeyDown(event) {
    if (event.key === "Escape" && open) {
      event.stopPropagation();
      setOpen(false);
      buttonRef.current?.focus();
    }
  }

  // Close when keyboard focus leaves the whole dropdown
  function handleBlur(event) {
    if (!wrapperRef.current?.contains(event.relatedTarget)) {
      setOpen(false);
    }
  }

  const selectedItems = items.filter((item) => selected.includes(item.id));
  const buttonText =
    selectedItems.length === 0
      ? placeholder
      : selectedItems.length === 1
        ? selectedItems[0].label
        : `${selectedItems.length} selected`;

  // Keep the original order, but group items that share a `group` name
  const groups = [];
  items.forEach((item) => {
    const name = item.group || "";
    let group = groups.find((g) => g.name === name);
    if (!group) {
      group = { name, items: [] };
      groups.push(group);
    }
    group.items.push(item);
  });

  return (
    <div className="multiselect" ref={wrapperRef} onKeyDown={handleKeyDown} onBlur={handleBlur}>
      <button
        type="button"
        id={buttonId}
        ref={buttonRef}
        className={selectedItems.length === 0 ? "multiselect-toggle placeholder" : "multiselect-toggle"}
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={panelId}
        aria-labelledby={`${labelId} ${buttonId}`}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        onClick={() => setOpen((current) => !current)}
      >
        <span className="multiselect-text">{buttonText}</span>
        <span className="multiselect-arrow" aria-hidden="true">▾</span>
      </button>

      {open && (
        // tabIndex={-1}: clicking an option's text (not the checkbox) moves focus
        // to the panel instead of "nowhere", so handleBlur doesn't close the list
        // before the click can select the option.
        <div id={panelId} className="multiselect-panel" role="group" aria-labelledby={labelId} tabIndex={-1}>
          {groups.map((group) => (
            <div key={group.name || "items"} className="multiselect-group">
              {group.name && <div className="multiselect-group-name">{group.name}</div>}
              {group.items.map((item) => (
                <label key={item.id} className="multiselect-option">
                  <input
                    type="checkbox"
                    checked={selected.includes(item.id)}
                    onChange={() => onToggle(item.id)}
                  />
                  {item.label}
                </label>
              ))}
            </div>
          ))}
        </div>
      )}

      {selectedItems.length > 0 && (
        <ul className="multiselect-chips" aria-label="Selected">
          {selectedItems.map((item) => (
            <li key={item.id} className="multiselect-chip">
              {item.label}
              <button type="button" onClick={() => onToggle(item.id)} aria-label={`Remove ${item.label}`}>
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default MultiSelectDropdown;
