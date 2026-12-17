import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { tutors } from "../data/mockTutors";
import { courses } from "../data/courses";
import "../stylesheet/HomePage.css";
import librarytutoring from "../assets/librarytutoring.png";
import glassesstudent from "../assets/glassesstudent.png";
import becomeatutor from "../assets/becomeatutor.png";

// Longest search text a user can type
const SEARCH_MAX = 40;

function HomePage() {

    const [search, setSearch] = useState("");
    const navigate = useNavigate();
    const featuredTutors = tutors;
    const featuredReviews = [
    {
        id: 1,
        rating: 5,
        comment: "My tutor helped me understand difficult concepts and feel more confident before my exam.",
        tutorName: "Daniel Ortiz",
        subject: "Mathematics"
    },
    {
        id: 2,
        rating: 4,
        comment: "Finding a tutor who worked with my schedule made studying much easier.",
        tutorName: "Priya Patel",
        subject: "Economics"

    },
    {
        id: 3,
        rating: 5,
        comment: "The online sessions during weekends helped me understand my coursework.",
        tutorName: "Leila Haddad",
        subject: "Physics"
    },
    {
        id: 4,
        rating: 5,
        comment: "A great way to get extra help with my courses.",
        tutorName: "David Kim",
        subject: "Computer Science"
    }
];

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


    const tutorScrollRef = useRef(null);
    useEffect(() => {
    const container = tutorScrollRef.current;

    if (!container) return;

    const interval = setInterval(() => {
        // Only scroll if more cards can fit off-screen
        if (container.scrollWidth <= container.clientWidth) {
            return;
        }

        // Pause while the user interacts with the cards
        if (container.matches(":hover, :focus-within")) {
            return;
        }

        // Respect reduced motion preferences
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            return;
        }

        const card = container.querySelector(".featured-tutor-card");

        if (!card) return;

        const gap = parseFloat(getComputedStyle(container).columnGap) || 0;
        const scrollAmount = card.offsetWidth + gap;

        // Return to the beginning after reaching the end
        if (
            container.scrollLeft + container.clientWidth >=
            container.scrollWidth - 5
        ) {
            container.scrollTo({
                left: 0,
                behavior: "smooth"
            });
        } else {
            container.scrollBy({
                left: scrollAmount,
                behavior: "smooth"
            });
    } 
}, 4000);

    return () => clearInterval(interval);

}, [featuredTutors.length]);

    return (
        <main>

            <section className="home-background">
                <div className="home-hero-layout">
                    {/* Welcome message and search on the left */}
                    <div className="home-hero-content">
                    <h1>
                <span className="welcome-text">Welcome to</span>
                <span className="gator-text">
                    Gator<span className="home-aid">Aid!</span>
                </span>
            </h1>

            <p>
                Find the right tutor for you.
            </p>

            <form onSubmit={handleSearch} className="home-search">
                <div className="search-field">
                    <svg
                        className="home-search-icon"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        aria-hidden="true"
                    >
                        <circle cx="11" cy="11" r="7" />
                        <path d="m16 16 4 4" />
                    </svg>
                    <input
                        type="search"
                        maxLength={SEARCH_MAX}
                        placeholder="Search by Course # or Tutor"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        autoFocus
                    />
                    <span className="search-char-count">
                        {search.length}/{SEARCH_MAX}
                    </span>
                </div>

                <button type="submit">Find a Tutor</button>
            </form>
        </div>

        {/* Both photos on the right */}
        <div className="home-hero-photos">
            <img
                src={librarytutoring}
                alt="Students studying together"
                className="hero-photo-square"
            />

            <img
                src={glassesstudent}
                alt="Student holding books"
                className="hero-photo-circle"
            />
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
                        <div className="featured-tutors-grid" ref={tutorScrollRef}>
                            {featuredTutors.map((tutor) => (
                                <article className="featured-tutor-card" key={tutor.id}>
                                   <div className="featured-tutor-avatar">
                                    {tutor.photo ? (
                                        <img
                                        src={tutor.photo}
                                        alt={tutor.name}
                                        className="featured-tutor-photo"
                                        />
                                    ) : (
                                        tutor.name?.charAt(0).toUpperCase() || "T"
                                    )}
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


            {/* Tutor Reviews */}
            <section className="home-reviews-section">
                <h2>What Our Students Say</h2>
                <p className="reviews-subtitle">
                    Hear about the tutoring experiences of fellow Gators.
                    </p>
                    {featuredReviews.length > 0 ? (
                        <div className="home-reviews-grid">
                            {featuredReviews.slice(0, 4).map((review) => (
                                <article className="home-review-card" key={review.id}>
                                    <div className="review-quote">“</div>
                                    <div
                                    className="home-review-rating"
                                    aria-label={`${review.rating} out of 5 stars`}
                                    >
                                        {[1, 2, 3, 4, 5].map((star) => (
                                            <span key={star} aria-hidden="true">
                                                {star <= review.rating ? "★" : "☆"}
                                            </span>
                                        ))}
                                    </div>

                                    <p className="home-review-text">
                                        {review.comment || "No written review provided."}
                                    </p>

                                    <div className="home-review-author">
                                        <div className="review-avatar">
                                            S
                                        </div>

                                        <div>
                                            <h3>SFSU Student</h3>
                                            <p>Tutor: {review.tutorName}</p>
                                            <p className="review-subject">{review.subject}</p>
                                        </div>
                                    </div>

                                </article>
                            ))}
                        </div>
                    ) : (
                        <p className="reviews-empty">
                            No student reviews available yet.
                        </p>
                    )}
            </section>

            <section className="what-we-offer">
                <h2>What We Offer</h2>
                <p className="how-subtitle">
        Tutoring designed around you.
    </p>

    <div className="steps-grid">

        {/* Peer Tutoring */}
        <div className="step-card">
            <div className="service-icon">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M2 10l10-5 10 5-10 5-10-5z" />
                    <path d="M6 12v5c3 3 9 3 12 0v-5" />
                    <path d="M22 10v6" />
                </svg>
            </div>

            <h3>Peer Tutoring</h3>
            <p>
                Connect with fellow SFSU students who
                understand your courses and academic needs.
            </p>
        </div>

        {/* Flexible Learning */}
        <div className="step-card">
            <div className="service-icon">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="4" y="3" width="16" height="13" rx="2" />
                    <path d="M4 16l-2 4h20l-2-4" />
                    <path d="M10 18h4" />
                </svg>
            </div>

            <h3>Flexible Learning</h3>
            <p>
                Choose between online and in-person tutoring.
            </p>
        </div>

        {/* Easy Scheduling */}
        <div className="step-card">
            <div className="service-icon">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="3" y="5" width="18" height="16" rx="2" />
                    <path d="M16 3v4M8 3v4M3 10h18" />
                    <path d="M8 15h2M14 15h2M8 18h2M14 18h2" />
                </svg>
            </div>

            <h3>Easy Scheduling</h3>
            <p>
                Explore tutor availability and request
                sessions that fit your schedule.
            </p>
        </div>
    </div>
    </section>
    </main>
    );
  
}

export default HomePage;