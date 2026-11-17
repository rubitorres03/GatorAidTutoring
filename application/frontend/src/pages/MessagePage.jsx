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

function MessagePage() {
  const { recipientId } = useParams();
  const validTutorId = getValidTutorId(recipientId);
  const [selectedTutor, setSelectedTutor] = useState(validTutorId);
  const [message, setMessage] = useState("");

  useEffect(() => {
    setSelectedTutor(validTutorId);
  }, [validTutorId]);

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

  function handleSubmit(event) {
    event.preventDefault();
    console.log({recipient_id: selectedTutor, message});
  }

  return (
    <main className="message-page">
      <div className="message-container">
        <h1>New Message</h1>

        <form className="message-form" onSubmit={handleSubmit}>
          <fieldset className="message-fieldset">
            <legend>Details</legend>

            <label htmlFor="tutor">
              Select Tutor
            </label>

            <select
              id="tutor"
              name="tutor"
              value={selectedTutor}
              onChange={(event) =>
                setSelectedTutor(event.target.value)
              }
            >
              {tutors.map((tutor) => (
                <option key={tutor.id} value={tutor.id}>
                  {tutor.name} — {tutor.subject}
                </option>
              ))}
            </select>

            <label htmlFor="message">
              Your Message
            </label>

            <textarea
              id="message"
              name="message"
              rows="7"
              maxLength="1000"
              placeholder="Introduce yourself & explain what help you are looking for. Be polite!"
              value={message}
              onChange={(event) =>
                setMessage(event.target.value)
              }
              required
            />
          </fieldset>

          <div className="message-actions">
            <button type="submit" className="message-submit">
              Send Message
            </button>
            <Link to={`/listings/${validTutorId}`} className="message-cancel">
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </main>
  );
}

export default MessagePage;