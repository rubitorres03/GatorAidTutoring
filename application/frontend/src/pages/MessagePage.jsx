import { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import "../stylesheet/MessagePage.css";

// this is needed only for right now since we only have 3 mock tutors
// but >3 on the db/search results page
function getValidTutorId(id) {
  const numberId = Number(id);

  if(!Number.isInteger(numberId) || numberId < 1) {
    return "1";
  }

  return String(Math.min(numberId, 3));
}

function MessagePage({ mode }) {
  const { id } = useParams();
  const validTutorId = getValidTutorId(id);
  const [selectedTutor, setSelectedTutor] = useState(validTutorId);
  const [message, setMessage] = useState("");
  const [selectedConversationId, setSelectedConversationId] = useState(id || "1");
  const [sent, setSent] = useState(false);
  const isTutor = mode === "tutor";

  useEffect(() => {
    setSelectedTutor(validTutorId);
    setSelectedConversationId(id || "1");
  }, [validTutorId, id]);

  // mock for now because m3 is only frontend
  const tutors = [
    {
      id: "1",
      name: "numba 1",
      subject: "Computer Science"
    },
    {
      id: "2",
      name: "fake data 2",
      subject: "Mathematics"
    },
    {
      id: "3",
      name: "just for show (3)",
      subject: "Economics"
    }
  ];

  const conversations = [
    {
      id: "1",
      studentName: "Stuart Dent",
      studentId: "1",
      subject: "Economics",
      messages: [
        {
          sender: "student",
          text: "Hi, I need help for my upcoming economics exam."
        }
      ]
    },
    {
      id: "2",
      studentName: "boo boo the fool",
      studentId: "7",
      subject: "bierman",
      messages: [
          {
            sender: "student",
            text: "omg i cant do it"
          }
      ]
    }
  ];

  const selectedTutorInfo = tutors.find(
    (tutor) => tutor.id === selectedTutor
  );

  const selectedConversation = conversations.find(
    (conversation) => conversation.id === selectedConversationId
  );

  function handleSubmit(event) {
    event.preventDefault();
    if(isTutor) {
      console.log({
        type: "tutor_reply",
        conversation_id: selectedConversationId,
        reply: message
      });
    } else {
      console.log({
        type: "student_message",
        recipient_id: selectedTutor,
        message
      });
    }

    setMessage("");
    setSent(true);
  }

  function selectConversation(conversationId) {
    setSelectedConversationId(conversationId);
    setSent(false);
    setMessage("");
  }

  return (
    <main className="message-page">
      <div className="message-container">
        <h1>{isTutor ? "Message Inbox" : "New Message"}</h1>

        <p className="message-intro">
          {isTutor
              ? "View messages from students and respond to tutoring requests."
              : "Contact a tutor about their tutoring services."}
        </p>

        {isTutor && (
          <section className="message-inbox">
            <h2>Received Messages</h2>

            <div className="message-inbox-list">
              {conversations.map((conversation) => (
                <button
                  type="button"
                  key={conversation.id}
                  className={
                    selectedConversationId === conversation.id 
                      ? "message-inbox-item active"
                      : "message-inbox-item"
                  }
                  onClick={() =>
                    selectConversation(conversation.id)
                  }>
                  <strong>
                    {conversation.studentName}
                  </strong>

                  <span>
                    [Subject] {conversation.subject}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        <form className="message-form" onSubmit={handleSubmit}>
          <fieldset className="message-fieldset">
            <legend>
              {isTutor ? "Conversation" : "Message Details"}
            </legend>

            {isTutor ? (<>
              <p>
                <strong>Student:</strong>{" "}
                {selectedConversation.studentName}
              </p>

              <p>
                <strong>Student ID:</strong>{" "}
                {selectedConversation.studentId}
              </p>

              <div className="conversation-display">
                {selectedConversation.messages.map(
                  (item, index) => (
                    <div key={index} className="conversation-message">
                      <strong>Message</strong>
                      <p>{item.text}</p>
                    </div>
                  )
                )}

                {sent && (
                  <div className="conversation-message tutor-message">
                    <strong>You</strong>
                    <p>Reply sent.</p>
                  </div>
                )}
              </div>

              <label htmlFor="message">
                Your Reply
              </label>

              <textarea
                id="message"
                name="message"
                rows="7"
                maxLength="1000"
                placeholder={"Write one reply to the student. Be complete — they cannot reply" +
                  " back and will have to send a new message if they have further questions!"}
                value={message}
                onChange={(event) =>
                  setMessage(event.target.value)
                }
                disabled={sent}
                required
              />
              </>
            ) : (<>
              <label htmlFor="tutor">
                Select Tutor
              </label>

              <select
                id="tutor"
                name="tutor"
                value={selectedTutor}
                onChange={(event) => {
                  setSelectedTutor(event.target.value);
                  setSent(false);
                }}
              >
                {tutors.map((tutor) => (
                  <option key={tutor.id} value={tutor.id}>
                    {tutor.name} —{" "}
                    {tutor.subject}
                  </option>
                ))}
              </select>

              <div className="conversation-display">
                <p>
                  New conversation with{" "}
                  <strong>{selectedTutorInfo.name}</strong>
                  .
                </p>
              </div>

              <label htmlFor="message">
                Your Message
              </label>

              <textarea
                id="message"
                name="message"
                rows="7"
                maxLength="1000"
                placeholder="Introduce yourself and explain what help you are looking for."
                value={message}
                onChange={(event) =>
                  setMessage(event.target.value)
                }
                disabled={sent}
                required
              />
             </>
            )}
          </fieldset>

          <div className="message-actions">
            <button
              type="submit"
              className="message-submit"
              disabled={sent}
            >
              {sent ? isTutor ? "Reply Sent" : "Message Sent"
                  : isTutor ? "Send Reply" : "Send Message"}
            </button>

            <Link to="/dashboard" className="message-cancel">
              Back to Dashboard
            </Link>
          </div>
        </form>
      </div>
    </main>
  );
}

export default MessagePage;