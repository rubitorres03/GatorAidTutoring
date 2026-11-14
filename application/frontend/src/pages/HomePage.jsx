import { Link } from "react-router-dom";

function HomePage() {
  return (
    <main className="home-page">
      <h1>Welcome to Gator Aid!</h1>

      <p>
        Find SFSU student tutors who can help
        you succeed in your classes.
      </p>

      <Link to="/listings">
        Explore Tutors
      </Link>
    </main>
  );
}

export default HomePage;