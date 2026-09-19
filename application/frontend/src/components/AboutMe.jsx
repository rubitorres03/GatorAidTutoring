import { Link } from "react-router-dom";

function AboutMe({ name, role, bio }) {
  return (
    <div className="about-page">
      <h1>{name}</h1>

      <h2>{role}</h2>

      <p>{bio}</p>

      <Link to="/">
        <button>Back to Team Page</button>
      </Link>
    </div>
  );
}

export default AboutMe;