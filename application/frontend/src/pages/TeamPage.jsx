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
      <main>
          <section className="team-background">
              <h1>Software Engineering SFSU</h1>
              <p>Fall 2026 | Team 04 | Section 01</p>
          </section>

          <div className="team-container">
              <h2>Meet Our Team</h2>

              <div className="team-members">
                  {teamMembers.map((member) => (
                      <Link key={member.id} to={`/about/${member.id}`}>
                          {member.name}
                      </Link>
                  ))}
              </div>
          </div>
      </main>
  );

}

export default TeamPage;
