import { Link, useParams } from "react-router-dom";

function MessagePage() {
  const { recipientId } = useParams();

  return (
    <main>
      <h1>Send a Message</h1>
      <p>scaffolding, not finished</p>
      <p>Sending message to... ID: {recipientId}</p>

      <form>
        <textarea
          placeholder="Hmm..what to say..."
          rows="6"
        />

        <br />

        <button type="submit">Send</button>
      </form>

      <Link to="/dashboard">
        <button>Cancel</button>
      </Link>
    </main>
  );
}

export default MessagePage;