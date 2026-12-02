import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { tutors } from "../data/mockTutors";
import { courses } from "../data/courses";
import "../stylesheet/HomePage.css";
import librarytutoring from "../assets/librarytutoring.png";
import glassesstudent from "../assets/glassesstudent.png";
import becomeatutor from "../assets/becomeatutor.png";

function HomePage() {

    const [search, setSearch] = useState("");
    const navigate = useNavigate();
    const featuredTutors = tutors.slice(0,3);
    const [featuredReviews] = useState([]);

    // This is used to send it
    // to the Search page as when it gets the query from
    // parameters it uses navigate so that it calls the /listing query
    // which then gets /listings from backend
    // and navigates to it which then sends us to the Tutor page.
    function handleSearch(event) {
        event.preventDefault();

        const parameters = new URLSearchParams();

        if (search.trim()) {
            parameters.set("search", search.trim());
        }

        const query = parameters.toString();

        if (query) {
            navigate(`/listings?${query}`);
        } else {
            navigate("/listings");
        }
    }

    return (
        <main>

            <section className="home-background">
                <div className="home-hero-layout">
                    {/* left tutoring photo */} 
                    <div className="home-hero-image">
                        <img src={librarytutoring} alt="Tutoring in library" />
                    </div>
                    {/*welcome message and search bar */}
                <div className="home-hero-content">
                <h1>
                    <span className="welcome-text">Welcome to</span>
                    <span className="gator-text">
                        Gator<span className="home-aid">Aid!</span>
                    </span>
                </h1>

                <p>
                    Find SFSU student tutors who can help
                    you succeed in your classes.
                </p>

                <form onSubmit={handleSearch} className="home-search">
                    <input type="search" placeholder="Search by Course # or Tutor" value={search} onChange={(event) => setSearch(event.target.value)}/>
                    <button type="submit">Find a Tutor</button>
                </form>
            </div> 

            {/* right student photo */}
            <div className="home-hero-image">
                <img src={glassesstudent} alt="picture of boy student" />
            </div>
            </div>
            </section>

            <section className="become-tutor-section">
                <div className="become-tutor-content">
                <h2>Want to Become a Tutor?</h2>
                <p> Share your knowledge and help fellow
                    SFSU students succeed in their courses.
                </p>
                <Link to="/login" className="become-tutor-button">
                Become a Tutor
                </Link>
                </div>
                <div className="become-tutor-image">
                    <img src={becomeatutor} alt="picture of girl tutor" />
                </div>
                </section>

            {/* Meet Our Tutors */}
            <section className="featured-tutors-section">
                <h2>Meet Our Tutors</h2>
                <p className="featured-subtitle">
                    Explore tutors at San Francisco State University.
                    </p>
                    {featuredTutors.length > 0 ? (
                        <div className="featured-tutors-grid">
                            {featuredTutors.map((tutor) => (
                                <article className="featured-tutor-card" key={tutor.id}>
                                    <div className="featured-tutor-avatar">
                                        {tutor.name?.charAt(0).toUpperCase() || "T"}
                                    </div>

                                    <h3>{tutor.name}</h3>

                                    <p>{tutor.major}</p>

                                    <Link to={`/tutors/${tutor.id}`}>
                                        View Profile
                                    </Link>

                                 </article>
                            ))}
                    </div>
                ) : (
                    <p className="featured-empty">
                        No tutors available at the moment.
                    </p>
                )}
            </section>


            <section className="how-it-works">
                <h2>How GatorAid Works</h2>
                <p className="how-subtitle">
                    Finding a tutor is easy! Just follow these simple steps.
                </p>

                <div className="steps-grid">

                    <div className="step-card">
                        <div className="step-number">1</div>
                        <h3>Find a Tutor</h3>
                        <p>
                            Search by SFSU course or browse available tutors.
                        </p>
                    </div>

                    <div className="step-card">
                        <div className="step-number">2</div>
                        <h3>Explore Profiles</h3>
                        <p>
                            View tutor profiles, supported courses, and tutoring availability.
                        </p>
                    </div>

                    <div className="step-card">
                        <div className="step-number">3</div>
                        <h3>Connect with a Tutor</h3>
                        <p>
                            Message tutors to discuss your academic needs and tutoring options.
                        </p>
                    </div>

                </div>
                </section>
        </main>
    );
  
}

export default HomePage;