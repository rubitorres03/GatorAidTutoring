import { Link, useParams } from "react-router-dom";

function TutorListingPage() {
  const { id } = useParams();

  return (
    <main>
      <h1>Tutor Listing</h1>
      <p>scaffolding, not finished</p>
      <p>Listing ID: {id}</p>
      <p>Tutor listing details will go here.</p>

      <Link to={`/messages/new/${id}`}>
        <button>Message Tutor</button>
      </Link>

      <Link to={`/listings/${id}/rate`}>
        <button>Rate Tutor</button>
      </Link>

      <Link to="/listings">
        <button>Back to Search</button>
      </Link>
    </main>
  );
}

export default TutorListingPage;