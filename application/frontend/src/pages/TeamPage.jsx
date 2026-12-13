
import { Link } from "react-router-dom";
import libraryImage from "../assets/librarytutoring.png";
import "../stylesheet/TeamPage.css";
import "../App.css";

const teamMembers = [
    { id: "rubi", name: "Rubi Torres", role: "Team Lead / Frontend Developer" },
    { id: "daniel", name: "Daniel Jose Dacumos", role: "Frontend Lead / Frontend Developer" },
    { id: "lucien", name: "Lucien Lucky", role: "Backend Developer" },
    { id: "allie", name: "Allie Young", role: "GitHub Maintainer / Backend Developer " },
    { id: "john", name: "John Tatlonghari", role: "Full-Stack Developer" },
    { id: "taylor", name: "Riley Taylor Drake", role: "DevOps / Backend Developer" },
    { id: "tanya", name: "Tanya Padilla", role: "Backend Lead / Backend Developer" },
];

function getInitials(name) {
    const parts = name.trim().split(/\s+/);

    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function TeamPage() {
    return (
        <main className="gator-team-page">
            <section className="gator-team-hero">
                <div className="gator-team-hero-content">
                    <span className="gator-team-eyebrow">SFSU · FALL 2026</span>
                    <h1>Meet the Team Behind GatorAid</h1>
                    <p>
                        We're Team 04, a group of San Francisco State University
                        Computer Science students building a platform to make
                        peer-to-peer tutoring more accessible.
                    </p>
                </div>

                <img
                    src={libraryImage}
                    alt="Students studying together in a library"
                    className="gator-team-hero-image"
                />
            </section>

            <section className="gator-team-intro">
                <span className="gator-team-eyebrow">ABOUT OUR PROJECT</span>
                <h2>Built by Students, for Students</h2>
                <p>
                    GatorAid is a student-focused tutoring platform designed to
                    help SFSU students connect with peers who can support their
                    academic goals. Our team combines frontend development,
                    backend engineering, database design, and user-centered
                    design to bring the project to life.
                </p>
            </section>

            <section className="gator-team-section">
                <div className="gator-team-section-heading">
                    <span className="gator-team-eyebrow">THE PEOPLE BEHIND THE CODE</span>
                    <h2>Our Development Team</h2>
                    <p>Meet the seven students working together on GatorAid.</p>
                </div>

                <div className="gator-team-grid team-members">
                    {teamMembers.map((member) => (
                        <Link
                            key={member.id}
                            to={`/about/${member.id}`}
                            className="gator-team-card team-member-card"
                        >
                            <div className="gator-team-avatar team-avatar" aria-hidden="true">
                                {member.name
                                    .split(" ")
                                    .map((part) => part[0])
                                    .slice(0, 2)
                                    .join("")}
                            </div>

                            <h3>{member.name}</h3>
                            <p>{member.role}</p>
                            <span className="gator-team-card-link">
                View Profile →
              </span>
                        </Link>
                    ))}
                </div>
            </section>
        </main>
    );
}

export default TeamPage;
