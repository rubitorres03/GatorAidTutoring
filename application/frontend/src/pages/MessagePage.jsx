import { useState } from "react";
import { Link } from "react-router-dom";
import { tutors } from "../data/mockTutors";
import "../stylesheet/MessagePage.css";

const mockConversations = [
  {
    id: "1",
    name: "Stuart Dent",
    subject: "Economics",
    message: "Hi, I need help for my upcoming economics exam.",
    reply: ""
  },
  {
    id: "2",
    name: "Alex Rivera",
    subject: "Computer Science",
    message: "Could you help me prepare for my exam?",
    reply: ""
  }
];

const mockMessages = [
  {
    id: "1",
    name: "Maya Chen",
    subject: "Data Structures",
    message: "Could you help me understand binary search trees?",
    reply: "Of course! We can review them on Wednesday."
  },
  {
    id: "2",
    name: "Daniel Ortiz",
    subject: "Calculus",
    message: "Could you help me review derivatives?",
    reply: ""
  }
];

function MessagePage({ mode, embedded = false, listingMode = false, tutorId, tutorName }) {
  const [selectedTutor, setSelectedTutor] = useState("");
  const [selectedId, setSelectedId] = useState("1");
  const [message, setMessage] = useState("");
  const [tab, setTab] = useState("new");
  const [listingSent, setListingSent] = useState(false);

  const [conversations, setConversations] = useState(() => {
    if (mode === "tutor") {
      return mockConversations;
    }
    return mockMessages;
  });

  const isTutor = mode === "tutor";
  const showHistory = !isTutor && !listingMode && tab === "history";
  const showConversations = isTutor || showHistory;
  const selectedConversation = conversations.find((item) => item.id === selectedId);

  let recipient = tutors.find((tutor) => String(tutor.id) === selectedTutor);
  let tableRows = tutors;
  let pageClass = "message-page";

  if (embedded) {
    pageClass += " embedded-message-page";
  }

  if (showConversations) {
    tableRows = conversations;
  }

  if (isTutor) {
    recipient = selectedConversation;
  }

  if (listingMode) {
    recipient = null;

    if (Number.isSafeInteger(Number(tutorId)) && Number(tutorId) > 0) {
      recipient = { id: tutorId, name: tutorName || "Tutor" };
    }
  }

  const sent = listingSent || Boolean(isTutor && selectedConversation && selectedConversation.reply);

  function selectRecipient(id) {
    if (showConversations) {
      setSelectedId(id);
    } else {
      setSelectedTutor(id);
    }

    if (!showHistory) {
      setMessage("");
    }
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (!recipient || !message.trim() || sent || showHistory) {
      return;
    }

    if (isTutor) {
      setConversations((current) => current.map((item) => {
        if (item.id === selectedId) {
          return { ...item, reply: message.trim() };
        }
        return item;
      }));
    } else if (listingMode) {
      setListingSent(true);
    } else {
      const newMessage = {
        id: String(conversations.length + 1),
        name: recipient.name,
        subject: "Tutoring Inquiry",
        message: message.trim(),
        reply: ""
      };

      setConversations([...conversations, newMessage]);
      setSelectedId(newMessage.id);
      setTab("history");
    }

    setMessage("");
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
            {!isTutor && "Contact tutors about their services."}
          </p>
        </header>

        <div className="message-fieldset">
          {!isTutor && !listingMode && (
            <div className="message-actions">
              <button type="button" aria-pressed={tab === "new"} onClick={() => setTab("new")}>
                New Message
              </button>
              <button type="button" aria-pressed={tab === "history"} onClick={() => setTab("history")}>
                My Messages ({conversations.length})
              </button>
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
                  </tr>
                </thead>
                <tbody>
                  {tableRows.map((item) => {
                    const selected = (showConversations && selectedId === String(item.id)) ||
                      (!showConversations && selectedTutor === String(item.id));

                    return (
                      <tr key={item.id} data-selected={selected}>
                        <td>
                          <label>
                            <input type="radio" name="recipient" checked={selected}
                              onChange={() => selectRecipient(String(item.id))}/>
                            {item.name}
                          </label>
                        </td>
                        <td>{item.subject || item.major}</td>
                        {showConversations && (
                          <td>{item.reply && "Replied"}{!item.reply && "Awaiting Reply"}</td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {showConversations && selectedConversation && (
            <div className="conversation-display">
              <h3>{selectedConversation.subject}</h3>
              <p>
                {isTutor && "From: "}
                {!isTutor && "Tutor: "}
                {selectedConversation.name}
              </p>

              <div className="conversation-message">
                <strong>{isTutor && "Student Message"}{!isTutor && "Your Message"}</strong>
                <p>{selectedConversation.message}</p>
              </div>

              {(showHistory || selectedConversation.reply) && (
                <div className="conversation-message tutor-message">
                  <strong>{isTutor && "Your Reply"}{!isTutor && "Tutor Reply"}</strong>
                  <p>{selectedConversation.reply || "Awaiting tutor response."}</p>
                </div>
              )}

              {selectedConversation.reply && <small>Conversation Completed</small>}
            </div>
          )}

          {!showHistory && !sent && (
            <form className="message-form" onSubmit={handleSubmit}>
              {!isTutor && (
                <div className="message-recipient">
                  <strong>To: </strong>
                  {recipient && recipient.name}
                  {!recipient && "No recipient selected"}
                </div>
              )}

              <label htmlFor="message">{isTutor && "Your Reply"}{!isTutor && "Your Message"}</label>

              <textarea id="message" rows="5" maxLength={1000}
                placeholder="Write your message here..."
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                disabled={!recipient}
                required/>

              <div className="message-actions">
                <small>{message.length} / 1000 characters</small>
                <button type="submit" className="message-submit" disabled={!recipient || !message.trim()}>
                  {isTutor && "Send Reply"}{!isTutor && "Send Message"}
                </button>
              </div>
            </form>
          )}

          {listingSent && <p role="status">Demo message submitted successfully.</p>}
          {listingMode && !recipient && <p>Messaging is currently unavailable for this tutor.</p>}

          {!embedded && (
            <Link to="/dashboard" className="message-cancel">Back to Dashboard</Link>
          )}
        </div>
      </div>
    </div>
  );
}

export default MessagePage;