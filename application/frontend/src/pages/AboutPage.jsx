
import { Link, useParams } from "react-router-dom";
import "../stylesheet/TeamPage.css";

const teamMembers = {
  rubi: {
    name: "Rubi Torres",
    role: "Team Lead / Frontend Developer",
    bio: "Computer Science student at SFSU graduating in December. My interests are UI/UX Design and Front End Development.",
  },
  daniel: {
    name: "Daniel Jose Dacumos",
    role: "Frontend Lead / Frontend Dev",
    bio: "I am a Computer Science student at SFSU graduating in Fall 2026. My interests are Software Development in the Frontend UI/UX and Databases.",
  },
  lucien: {
    name: "Lucien Lucky",
    role: "Backend",
    bio: "Hi, I'm a COMPSCI student at SFSU graduating in Spring of 2027. My interests are databases and backend engineering.",
  },
  allie: {
    name: "Allie Young",
    role: "Github Manager",
    bio: "I am a 4th year CS student at SFSU with an interest in game dev.",
  },
  john: {
    name: "John Tatlonghari",
    role: "Full-Stack Developer",
    bio: "Computer Science student at SFSU expected to graduate May 2027. My interests are primarily in backend development and product design.",
  },
  taylor: {
    name: "Riley Taylor Drake",
    role: "DevOps / Backend Dev",
    bio: "I am a Computer Science student graduating in Spring 2027. My interests are in Operating Systems, FPGAs, and Video Games Development.",
  },
  tanya: {
    name: "Tanya Padilla",
    role: "Backend Lead / Backend Developer",
    bio: "Fifth year Computer Science student at SFSU, graduating this fall semester. My interests are app development and UI/UX Design.",
  },
};

function AboutPage() {
  const { name } = useParams();
  const member = teamMembers[name];

  if (!member) {
    return (
        <main className="gator-member-page">
          <h1>Team member not found</h1>
          <Link to="/team" className="gator-member-back">
            ← Back to Our Team
          </Link>
        </main>
    );
  }

  const initials = member.name
      .split(" ")
      .map((part) => part[0])
      .slice(0, 2)
      .join("");

  return (
      <main className="gator-member-page">
        <Link to="/team" className="gator-member-back">
          ← Back to Our Team
        </Link>

        <article className="gator-member-profile">
          <div className="gator-member-avatar" aria-hidden="true">
            {initials}
          </div>

          <span className="gator-team-eyebrow">
          GATORAID · TEAM 04
        </span>

          <h1>{member.name}</h1>
          <p className="gator-member-role">{member.role}</p>

          <div className="gator-member-divider" />

          <h2>About Me</h2>
          <p className="gator-member-bio">{member.bio}</p>

          <Link to="/team" className="gator-member-button">
            Meet the Rest of the Team
          </Link>
        </article>
      </main>
  );
}

export default AboutPage;
