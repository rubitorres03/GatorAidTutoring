import { Link } from "react-router-dom";

function DashboardPage() {
  return (
    <main>
      <h1>Dashboard</h1>
      <p>scaffolding, not finished</p>

      <Link to="/messages">
        <button>View Messages</button>
      </Link>

      <h2>Student Options</h2>
      <Link to="/listings">
        <button>Find a Tutor</button>
      </Link>

      <h2>Tutor Options</h2>
      <Link to="/listings/new">
        <button>Create Tutor Listing</button>
      </Link>
    </main>
  );
}

export default DashboardPage;