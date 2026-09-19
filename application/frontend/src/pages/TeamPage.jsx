import { Link } from "react-router-dom";
import "../App.css";

function TeamPage() {
  return (
    <div className="team-page">
      <header>
        <h1>Software Engineering SFSU</h1>
        <h2>Fall 2026</h2>
        <h2>Team 04</h2>
        <h2>Sec 01</h2>
      </header>

      <main>
        <h2>Meet Our Team</h2>

        <div className="team-members">

          <Link to="/rubi">
            <button>Rubi Torres</button>
          </Link>

          <Link to="/daniel">
          <button>Daniel Jose Dacumos</button>
          </Link>

          <Link to="/lucien">
          <button>Lucien Lucky</button>
          </Link>

          <Link to="/allie">
          <button>Allie Young</button>
          </Link>

          <Link to="/john">
          <button>John Tatlonghari</button>
          </Link>

          <Link to="/taylor">
          <button>Riley Taylor Drake</button>
          </Link>
          
          <button>Member 7</button>

        </div>
      </main>
    </div>
  );
}

export default TeamPage;
