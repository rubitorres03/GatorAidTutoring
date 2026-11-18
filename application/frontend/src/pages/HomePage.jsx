import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { courses } from "../data/courses";
import "../stylesheet/HomePage.css";

function HomePage() {

    const [search, setSearch] = useState("");
    const navigate = useNavigate();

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
                <h1>Welcome to Gator Aid!</h1>

                <p>
                    Find SFSU student tutors who can help
                    you succeed in your classes.
                </p>

                <form onSubmit={handleSearch} className="home-search">
                    <input type="search" placeholder="Search by Course # or Tutor" value={search} onChange={(event) => setSearch(event.target.value)}/>
                    <button type="submit">Find a Tutor</button>
                </form>

                <Link to="/listings">Explore Tutors</Link>
            </section>

            <section className="home-section">
                <h2>Explore Courses</h2>

                <div className="course-grid">
                    {courses.map((course) => (
                    <Link key={course} to={`/listings?course=${encodeURIComponent(course)}`}>
                        <h3>{course}</h3>
                        <span>Browse Tutors →</span>
                    </Link>
                    ))}
                </div>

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

            
            <section className="become-tutor-section">
                <h2>Want to Become a Tutor?</h2>
                <p> Share your knowledge and help fellow
                    SFSU students succeed in their courses.
                </p>
                <Link to="/login" className="become-tutor-button">
                Become a Tutor
                </Link>
                </section>
        </main>
    );
  
}

export default HomePage;