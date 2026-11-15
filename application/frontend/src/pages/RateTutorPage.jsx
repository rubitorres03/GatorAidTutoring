import { Link, useParams } from "react-router-dom";

function RateTutorPage() {
  const { id } = useParams();

  return (
    <main>
      <h1>Rate Tutor</h1>
      <p>scaffolding, not finished</p>
      <p>Rating page for tutor listing #{id}</p>

      <button>Submit Rating</button>

      <Link to={`/listings/${id}`}>
        <button>Back to Tutor Listing</button>
      </Link>
    </main>
  );
}

export default RateTutorPage;