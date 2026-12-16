import useActionConfirmation from "../components/useActionConfirmation";
import Loading from "../components/Loading";
import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useCurrentAccountId } from "../services/useCurrentAccountId";
import "../stylesheet/MessagePage.css";

const TEXT_MAX = 600;

function validId(value) {
  const id = Number(value);
  if (Number.isSafeInteger(id) && id > 0) return id;
  return null;
}

function MessagePage({ mode, embedded = false, listingMode = false,
  tutorId, tutorName, listingId, listingTitle, availableTutors = [] }) {
  const { askConfirmation, confirmationDialog } = useActionConfirmation();
  const [selectedTutor, setSelectedTutor] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [message, setMessage] = useState("");
  const [tab, setTab] = useState("new");
  const [listingSent, setListingSent] = useState(false);

  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(!listingMode);
  const [sending, setSending] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [deleteItem, setDeleteItem] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const deleteDialog = useRef(null);
  const deleteTitleId = useId();
  const deleteDescriptionId = useId();
  const [error, setError] = useState("");

  const isTutor = mode === "tutor" && !listingMode;
  const isStudentDashboard = mode === "student" && embedded && !listingMode;
  const showHistory = !isTutor && !listingMode && (isStudentDashboard || tab === "history");
  const showConversations = isTutor || showHistory;
  const currentAccountId = validId(useCurrentAccountId());
  const hasListing = listingMode && (listingId != null || Boolean(listingTitle));
  const currentListingId = validId(listingId);

  useEffect(() => {
    let active = true;
    setMessages([]);
    setSelectedId("");
    setDeleteItem(null);
    setDeleteError("");
    setError("");

    if (listingMode || !currentAccountId) {
      setLoading(false);
      if (!listingMode) {
        setError("A logged-in account is required to view messages.");
      }
      return;
    }

    setLoading(true);
    fetch("/api/messages", { credentials: "include" })
      .then(async (response) => {
        const data = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error((data && data.error) || `Could not retrieve messages (${response.status}).`);
        }
        if (!Array.isArray(data)) {
          throw new Error("The message API returned an unexpected response.");
        }
        if (active) {
          setMessages(data);
        }
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };

  }, [currentAccountId, listingMode]);

  useEffect(() => {
    const dialog = deleteDialog.current;
    if (!dialog) return;

    if (deleteItem && !dialog.open) {
      dialog.showModal();
    } else if (!deleteItem && dialog.open) {
      dialog.close();
    }

  }, [deleteItem]);

  const conversations = messages.filter((item) => {
    if (!currentAccountId) return false;
    if (isTutor) return validId(item.tutor_account_id) === currentAccountId;
    return validId(item.student_account_id) === currentAccountId;
  }).map((item) => {
    let name = item.tutor_name;
    if (isTutor) name = item.student_name;

    const relatedListingId = validId(item.tutor_listing_id);
    let subject = "Direct Message";

    if (relatedListingId) {
      subject = item.listing_title || `Listing #${relatedListingId}`;
    }

    return {
      id: String(item.message_id), name,
      listingId: relatedListingId,
      subject,
      message: item.message_text, reply: item.reply_text || ""
    };
  });

  const tutors = availableTutors.map((item) => {
    let id = item.account_id;
    if (id == null) id = item.tutor_account_id;
    return {
      id: validId(id),
      name: item.name || item.tutor_name || "Tutor",
      major: item.major || item.department || ""
    };
  }).filter((item) => item.id !== null);

  let tableRows = tutors;
  let recipient = tutors.find((item) => String(item.id) === selectedTutor);
  let pageClass = "message-page";

  if (showConversations) {
    tableRows = conversations;
    recipient = conversations.find((item) => item.id === selectedId) || conversations[0];
  }

  if (listingMode) {
    recipient = null;
    const id = validId(tutorId);
    if (id) recipient = { id, name: tutorName || "Tutor" };
  }

  if (embedded) pageClass += " embedded-message-page";

  const sent = listingSent || Boolean(isTutor && recipient && recipient.reply);

  let isSelf = false;

  if (!showConversations && recipient && currentAccountId) {
    isSelf = validId(recipient.id) === currentAccountId;
  }

  let canSend = true;

  if (!recipient || !message.trim() || message.trim().length > TEXT_MAX) { canSend = false;}
  if (sent || showHistory || loading || sending || deletingId || isSelf) { canSend = false;}
  if (!currentAccountId) { canSend = false; }
  if (hasListing && !currentListingId) { canSend = false; }

  function selectRecipient(id) {
    if (showConversations) {
      setSelectedId(id);
    } else {
      setSelectedTutor(id);
    }

    if (!showHistory) {
      setMessage("");
      setError("");
    }
  }

  function getDeleteButtonMessage(item) {
      if (!isTutor) {
        return "Deletion is not available in student history.";
      }

      if (!item.reply.trim()){
        return "Send a reply before deleting this conversation.";
      }
      return "Delete conversation";
  }

  function openDeletePopup(item) {
    if (!isTutor || loading || sending || deletingId || !currentAccountId) return;
    if (!validId(item.id) || !item.reply.trim()) return;

    setDeleteError("");
    setDeleteItem(item);
  }

  function closeDeletePopup() {
    if (deletingId) return;
    setDeleteItem(null);
    setDeleteError("");
  }

  async function handleDelete() {
    const item = deleteItem;
    if (!item) return;
    if (!isTutor || loading || sending || deletingId || !currentAccountId) return;
    if (!validId(item.id) || !item.reply.trim()) return;

    setDeletingId(item.id);
    setDeleteError("");
    setError("");

    try {
      const response = await fetch(`/api/messages/${item.id}`, {
        method: "DELETE",
        credentials: "include"
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error((data && data.error) || `Could not delete message (${response.status}).`);
      }

      setMessages((current) => current.filter((entry) => String(entry.message_id) !== item.id));
      if (recipient && recipient.id === item.id) {
        setSelectedId("");
        setMessage("");
      }
      setDeleteItem(null);
    } catch (err) {
      setDeleteError(err.message);
    } finally {
      setDeletingId("");
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!canSend) return;

    askConfirmation(
      isTutor ? "Send reply?" : "Send message?",
      isTutor
        ? "Are you sure you want to send your reply?"
        : "Each conversation allows one student message and one tutor reply. Please review your message before sending.",
      isTutor ? "Send Reply" : "Send Message",
      sendMessage
    );
  }

  async function sendMessage() {
    if (!canSend) return;

    setSending(true);
    setError("");

    try {
      let url = "/api/messages";
      let body = { tutor_account_id: recipient.id, message_text: message.trim() };

      if (isTutor) {
        url += `/${recipient.id}/reply`;
        body = { reply_text: message.trim() };
      } else if (hasListing) {
        body.tutor_listing_id = currentListingId;
      }

      const response = await fetch(url, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error((result && result.error) || `Could not submit message (${response.status}).`);
      }
      if (!result || !result.message_id) {
        throw new Error("The message API returned an unexpected response.");
      }

      if (isTutor) {
        setMessages((current) => current.map((item) => {
          if (String(item.message_id) === recipient.id) {
            return { ...item, ...result };
          }
          return item;
        }));
      } else if (listingMode) {
        setListingSent(true);
      } else {
        setMessages((current) => [{ ...result, tutor_name: recipient.name }, ...current]);
        setSelectedId(String(result.message_id));
        setTab("history");
      }
      setMessage("");
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className={pageClass}>
      <div className="message-container">
        <header>
          <h2>
            {isTutor && "Message Inbox"}
            {listingMode && "Message Tutor"}
            {!isTutor && !listingMode && "Messages"}
          </h2>
          <p>
            {isTutor && "View and respond to student inquiries."}
            {isStudentDashboard && "View your sent messages and tutor replies. To contact a tutor, visit their profile or listing."}
            {!isTutor && !isStudentDashboard && "Contact tutors about their services."}
          </p>
        </header>

        <div className="message-fieldset">
          {loading && <Loading small />}
          {error && <p role="alert">{error}</p>}
          {hasListing && !currentListingId && (
            <p role="alert">The listing ID is missing or invalid. Messaging is unavailable.</p>
          )}
          {!isTutor && !listingMode && !isStudentDashboard && (
            <div className="message-actions">
              <button type="button" aria-pressed={tab === "new"} disabled={sending} onClick={() => setTab("new")}>
                New Message
              </button>
              <button type="button" aria-pressed={tab === "history"} disabled={sending} onClick={() => setTab("history")}>
                My Messages ({conversations.length})
              </button>
            </div>
          )}

          {isStudentDashboard && (
            <div className="message-actions">
              <Link to="/listings" className="message-listing-button">
                Explore Listings
              </Link>
            </div>
          )}

          {!listingMode && (
            <div className="message-inbox">
              <table>

                <thead>
                  <tr>
                    <th>{isTutor && "From"}{!isTutor && "Tutor"}</th>
                    <th>{showConversations && "Subject"}{!showConversations && "Department"}</th>
                    {showConversations && <th>Status</th>}
                    {showConversations && <th className="message-delete-cell">Delete</th>}
                  </tr>
                </thead>

                <tbody>
                  {tableRows.map((item) => (
                    <tr key={item.id} data-selected={recipient === item}>
                      <td>
                        <label>
                          <input type="radio" name="recipient" checked={recipient === item}
                            disabled={sending || Boolean(deletingId)} onChange={() => selectRecipient(String(item.id))}/>
                          {item.name}
                        </label>
                      </td>
                      <td>{item.subject || item.major}</td>

                      {showConversations && (
                        <td>
                          {item.reply && <span className="message-status message-status--replied">Replied</span>}
                          {!item.reply && <span className="message-status message-status--awaiting">Awaiting Reply</span>}
                        </td>
                      )}

                      {showConversations && (
                        <td className="message-delete-cell">
                          <button
                            type="button"
                            className="message-delete"
                            title={getDeleteButtonMessage(item)}
                            disabled={!isTutor || !item.reply.trim() || loading || sending || Boolean(deletingId)}
                            onClick={() => openDeletePopup(item)}>
                            {deletingId === item.id && "Deleting..."}
                            {deletingId !== item.id && "Delete"}
                          </button>
                        </td>
                      )}

                    </tr>
                  ))}
                  {!loading && tableRows.length === 0 && (
                    <tr>
                      <td colSpan={2 + 2 * Number(showConversations)}>
                        {showConversations && "No messages yet."}
                        {!showConversations && "No tutors available."}
                      </td>
                    </tr>
                  )}

                </tbody>
              </table>
            </div>
          )}

          {showConversations && recipient && (
            <div className="conversation-display">
              <h3>{recipient.subject}</h3>
              <p>
                {isTutor && "From: "}
                {!isTutor && "Tutor: "}
                {recipient.name}
              </p>

              {recipient.listingId && (
                <div className="message-related-listing">
                  <div className="message-listing-info">
                    <span>Related Listing: <strong>{recipient.subject}</strong></span>
                  </div>
                  <Link
                    to={`/listings/${recipient.listingId}`}
                    className="message-listing-button"
                  >
                    View Listing
                    <span aria-hidden="true">→</span>
                  </Link>
                </div>
              )}

              <div className="conversation-message">
                <strong>{isTutor && "Student Message"}{!isTutor && "Your Message"}</strong>
                <p>{recipient.message}</p>
              </div>

              {(showHistory || recipient.reply) && (
                <div className="conversation-message tutor-message">
                  <strong>{isTutor && "Your Reply"}{!isTutor && "Tutor Reply"}</strong>
                  <p>{recipient.reply || "Awaiting tutor response."}</p>
                </div>
              )}

              {recipient.reply && <small>Conversation Completed</small>}
            </div>
          )}

          {!showHistory && !sent && (!isTutor || recipient) && (
            <form className="message-form" onSubmit={handleSubmit}>
              {!isTutor && (
                <div className="message-recipient">
                  <strong>To: </strong>
                  {recipient && recipient.name}
                  {!recipient && "No recipient selected"}
                </div>
              )}

              {hasListing && currentListingId && (
                <div className="message-related-listing">
                  <div className="message-listing-info">
                    <span>Related Listing: <strong>{listingTitle || `Listing #${currentListingId}`}</strong></span>
                  </div>
                </div>
              )}

              <label htmlFor="message">{isTutor && "Your Reply"}{!isTutor && "Your Message"}</label>

              {isSelf && (<p role="status">You cannot send a message to yourself.</p>)}

              {!isTutor && (
                <p className="message-limit-notice">
                  Each conversation allows one student message and one tutor reply.
                  Please review your message carefully before sending.
                </p>
              )}

              <textarea id="message" rows="5" maxLength={TEXT_MAX}
                placeholder="Write your message here..."
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                disabled={!recipient || sending || Boolean(deletingId) || loading || isSelf || !currentAccountId}
                required/>

              <div className="message-actions">
                <small>{message.length} / {TEXT_MAX} characters</small>
                <button type="submit" className="message-submit" disabled={!canSend}>
                  {sending && "Sending..."}
                  {!sending && isTutor && "Send Reply"}
                  {!sending && !isTutor && "Send Message"}
                </button>
              </div>
            </form>
          )}

          {listingSent && <p role="status">Message sent successfully.</p>}
          {listingMode && !recipient && <p>Messaging is currently unavailable for this tutor.</p>}

          {!embedded && (
            <Link to="/dashboard" className="message-cancel">Back to Dashboard</Link>
          )}
        </div>
      </div>

      <dialog ref={deleteDialog} className="message-delete-dialog" aria-labelledby={deleteTitleId} aria-describedby={deleteDescriptionId}
        onCancel={(event) => {
          event.preventDefault();
          closeDeletePopup();
        }}>

        <h2 id={deleteTitleId}>Delete Conversation?</h2>
        <p id={deleteDescriptionId}>
          This will permanently delete the message and reply for both users.
        </p>

        {deleteError && <p className="message-delete-error" role="alert">{deleteError}</p>}

        <div className="message-delete-dialog-actions">

          <button type="button" className="message-delete-cancel"
            autoFocus disabled={Boolean(deletingId)} onClick={closeDeletePopup}>
            Cancel
          </button>

          <button type="button" className="message-delete-confirm"
            disabled={!deleteItem || Boolean(deletingId)} onClick={handleDelete}>
            {deletingId && "Deleting..."}
            {!deletingId && "Delete"}
          </button>

        </div>
      </dialog>
    {confirmationDialog}
    </div>
  );
}

export default MessagePage;
