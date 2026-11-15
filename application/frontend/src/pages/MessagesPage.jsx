import { Link } from "react-router-dom";

function MessagesPage() {
  return (
    <main>
      <h1>Messages</h1>
      <p>scaffolding, not finished</p>

      <p>No messages yet.</p>

      <Link to="/messages/new/1">
        <button>New Message</button>
      </Link>

      <Link to="/dashboard">
        <button>Back to Dashboard</button>
      </Link>
    </main>
  );
}

export default MessagesPage;