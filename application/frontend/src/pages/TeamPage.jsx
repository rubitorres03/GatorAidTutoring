import { Link } from "react-router-dom";
import "../App.css";

function TeamPage() {

  const teamMembers = [
    { id: "rubi", name: "Rubi Torres" },
    { id: "daniel", name: "Daniel Jose Dacumos" },
    { id: "lucien", name: "Lucien Lucky" },
    { id: "allie", name: "Allie Young" },
    { id: "john", name: "John Tatlonghari" },
    { id: "taylor", name: "Riley Taylor Drake" },
    { id: "tanya", name: "Tanya Padilla" },
  ];
  
  return (
    <div className="team-page">
      <header>
        <h1>Software Engineering SFSU</h1>
        <h2>Fall 2026 | Team 04 | Section 01</h2>
      </header>
      <main>
        <h2>Meet Our Team</h2>
        <div className="team-members">
          {teamMembers.map((member) => (
            <Link key={member.id} to={`/about/${member.id}`}>
              <button>{member.name}</button>
            </Link>
          ))}
        </div>

        <h2>Backend Test</h2>
          <Link to="/backend">
            <button>Backend Connection</button>
          </Link>
          
      </main>
    </div>

  );
}

export default TeamPage;
