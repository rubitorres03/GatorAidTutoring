import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { categories } from "../data/categories";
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
                <h2>Explore by category</h2>

                <div className="category-grid">
                    {categories.map((category) => (
                    <Link key={category} to={`/listings?category=${encodeURIComponent(category)}`}>
                        <h3>{category}</h3>
                        <span>Browse Tutors →</span>
                    </Link>
                    ))}
                </div>

            </section>

        </main>
    );
  
}

export default HomePage;