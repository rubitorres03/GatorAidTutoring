import { Link, useParams } from "react-router-dom";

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
      <div className="about-page">
        <h1>Team member not found</h1>
        <Link to="/team">Back to Team Page</Link>
      </div>
    );
  }

  return (
    <div className="about-page">
      <h1>{member.name}</h1>
      <h2>{member.role}</h2>
      <p>{member.bio}</p>

      <Link to="/team">
        <button>Back to Team Page</button>
      </Link>
    </div>
  );
}

export default AboutPage;