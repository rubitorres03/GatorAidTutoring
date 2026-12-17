import Loading from "./Loading";
import { useEffect, useState } from "react";
import { getMyGeneralAvailability, saveMyGeneralAvailability } from "../services/availabilityService";
import { timeOptions } from "../utils/formatDateTime";
import "../stylesheet/AvailabilityManager.css";

const RECURRENCES = ["Weekly", "Biweekly", "Once", "Daily"];
const weekdayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function localDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function newSlot() {
  const now = new Date();
  return {
    id: `new-${Date.now()}-${Math.random()}`,
    start_date: localDateString(now),
    start_time: "09:00",
    end_time: "10:00",
    recurrence: "Weekly",
    end_date: "",
  };
}

function weekday(date) {
  if (!date) return "";
  const parsed = new Date(`${date}T12:00:00`);
  return Number.isNaN(parsed.getTime()) ? "" : weekdayNames[parsed.getDay()];
}

// A failed save is reported through `onError` (the dashboard's error pop-up).
// A failed load stays as text in the panel, since the panel is empty because of it.
export default function AvailabilityManager({ onError }) {
  const [slots, setSlots] = useState([]);
  const [hasTutorProfile, setHasTutorProfile] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getMyGeneralAvailability().then((data) => {
      if (!active) return;
      setHasTutorProfile(data !== null);
      setSlots((data || []).map((row) => ({
        id: row.availability_id,
        start_date: row.start_date,
        start_time: row.start_time.slice(0, 5),
        end_time: row.end_time.slice(0, 5),
        recurrence: row.recurrence,
        end_date: row.end_date || "",
      })));
    }).catch(() => {
      if (active) setError("Could not load your availability.");
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  function updateSlot(id, field, value) {
    setSlots((old) => old.map((slot) => slot.id === id ? { ...slot, [field]: value } : slot));
    setDirty(true);
    setMessage("");
    setError("");
  }

  function addSlot() {
    setSlots((old) => [...old, newSlot()]);
    setDirty(true);
    setMessage("");
    setError("");
  }

  function removeSlot(id) {
    setSlots((old) => old.filter((slot) => slot.id !== id));
    setDirty(true);
    setMessage("");
    setError("");
  }

  async function handleSave(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSaving(true);
    try {
      const saved = await saveMyGeneralAvailability(slots);
      setSlots(saved.map((row) => ({
        id: row.availability_id,
        start_date: row.start_date,
        start_time: row.start_time.slice(0, 5),
        end_time: row.end_time.slice(0, 5),
        recurrence: row.recurrence,
        end_date: row.end_date || "",
      })));
      setDirty(false);
      setMessage("Availability saved. New listings can import these hours.");
    } catch (err) {
      onError(err.message || "Could not save availability.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="availability-manager dashboard-card" aria-labelledby="availability-manager-title">
      <div className="availability-heading">
        <div>
          <h3 id="availability-manager-title">Manage Availability</h3>
          <p>Set the days and times you're available for tutoring. Your listing form can import these hours.</p>
        </div>
      </div>
      {loading ? <Loading small /> : !hasTutorProfile ? (
        <p>Create a tutor profile before setting your tutoring availability.</p>
      ) : (
        <form onSubmit={handleSave}>
          {slots.length === 0 && <p>You don't have any general availability yet. Add a time slot to begin.</p>}
          <div className="availability-rows">
            {slots.map((slot, index) => (
              <fieldset key={slot.id} className="availability-row">
                <legend>Time slot {index + 1}</legend>
                <div className="availability-fields">
                  <label>Start date
                    <input type="date" required value={slot.start_date} onChange={(e) => updateSlot(slot.id, "start_date", e.target.value)} />
                  </label>
                  <label>Repeats
                    <select value={slot.recurrence} onChange={(e) => updateSlot(slot.id, "recurrence", e.target.value)}>
                      {RECURRENCES.map((option) => <option key={option}>{option}</option>)}
                    </select>
                  </label>
                  <label>Start time
                    <select required value={slot.start_time} onChange={(e) => updateSlot(slot.id, "start_time", e.target.value)}>
                      {timeOptions(slot.start_time).map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                    </select>
                  </label>
                  <label>End time
                    <select required value={slot.end_time} onChange={(e) => updateSlot(slot.id, "end_time", e.target.value)}>
                      {timeOptions(slot.end_time).map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                    </select>
                  </label>
                  {slot.recurrence !== "Once" && (
                    <label>Repeat until (optional)
                      <input type="date" min={slot.start_date || undefined} value={slot.end_date} onChange={(e) => updateSlot(slot.id, "end_date", e.target.value)} />
                    </label>
                  )}
                </div>
                <div className="availability-row-footer">
                  <span>{slot.recurrence === "Once" ? "One-time session" : `Every ${slot.recurrence === "Biweekly" ? "other " : ""}${slot.recurrence === "Daily" ? "day" : weekday(slot.start_date)}`}</span>
                  <button type="button" className="availability-remove" onClick={() => removeSlot(slot.id)}>Remove</button>
                </div>
              </fieldset>
            ))}
          </div>
          <div className="availability-actions">
            <button type="button" className="availability-add" onClick={addSlot}>+ Add Time Slot</button>
            <button type="submit" className="availability-save" disabled={!dirty || saving}>{saving ? "Saving..." : "Save Availability"}</button>
          </div>
          {error && <p className="availability-error" role="alert">{error}</p>}
          {message && <p className="availability-success" role="status">{message}</p>}        </form>
      )}
    </section>
  );
}
