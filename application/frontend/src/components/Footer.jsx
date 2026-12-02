import {Link} from "react-router-dom";
import "../stylesheet/Footer.css";

function Footer() {
    return (
        <footer className="site-footer">
            <div className="footer-content">
                {/* Gatoraid information */}
                <div className="footer-brand">
                    <Link to="/" className="footer-logo">
                        Gator<span>Aid</span>
                    </Link>

                    <p>
                        Connecting SFSU students through peer tutoring and academic support.
                    </p>
                </div>

                {/* Navigation links */}
                <div className="footer-links">
                    <h3>Quick Links</h3>
                    <Link to="/">Home</Link>
                    <Link to="/listings">Explore Tutors</Link>
                    <Link to="/login">Become a Tutor</Link>
                </div>

                {/* About the project */}
                <div className="footer-about">
                    <h3>About GatorAid</h3>

                    <Link to="/team">Meet Our Team</Link>

                    <p>
                        Built by SFSU students,
                        for SFSU students.
                    </p>
                </div>

            </div>

            {/* Bottom footer */}
            <div className="footer-bottom">
                <p>
                    © {new Date().getFullYear()} GatorAid |
                    San Francisco State University |
                    CSC 648 Team 04
                </p>

                <p>
                    A student-developed software engineering project.
                </p>
            </div>

        </footer>
    );
}

export default Footer;