import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "../stylesheet/SearchPage.css";

function SearchPage() {
  
  // Note for Category: We need to change it to Subject
  // just so it's more clear specifically in the backend
  // it will be category for now to Match

  // From validateListingSearch these are our parameters
  // const allowedParams = ["search", "category"];
  const [search, setSearch] = useState("");
  const [searchButton, setSearchButton] = useState("");
  const [category, setCategory] = useState("");

  // Current List
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Here to easily add Categories
  const categories = [
    "",
    "Computer Science",
    "Mathematics",
    "Economics",
  ];

  useEffect(() => {
    async function loadListings() {
      setLoading(true);
      setError("");

      try {
        // This is using URLSearchParams, so basically
        // this will check both the category and what your searching via text
        // category is an option we click similar to the figma example
        const parameters = new URLSearchParams({
          search: searchButton.trim(),
          category: category,
        });

        //It'll request the /api/listing based off parameters from 
        // middleware backend.
        const response = await fetch(`/api/listings?${parameters}`);

        if (!response.ok) {
          throw new Error("Unable to load listings");
        }

        // Waits for the api to response
        const data = await response.json();
        
        // Stores results based off listing controller.js
        setListings(data.results);
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    }

    loadListings();
  }, [searchButton, category]);

  let tutorList; 

  // Messages
  if (loading) {
    tutorList = <p>Loading...</p>;
  } else if (error) {
    tutorList = <p>{error}</p>;
  } else if (listings.length === 0) {
    tutorList = <p>No listings found.</p>;
  } else {

    // listings.map is used to show a list
    // of the Tutor Listing
    tutorList = listings.map((listing) => (
      <div className="tutor-container" key={listing.id}>
        <h2>{listing.title}</h2>
        <p>{listing.description}</p>
        <p>Category: {listing.category}</p>
        <p>${listing.price}</p>
        <Link className="listing-details-link" to={`/listings/${listing.id}`}>View details</Link>
      </div>
    ));
  }

  return (
    <div>

      <div className="search-container">
        <h1>Find a Tutor</h1>
        <p>Search for SFSU students who can help you succeed.</p>

        <div className="search-items">
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            {categories.map((item) => (
              <option key={item} value={item}>
                {item || "All Categories"}
              </option>
            ))}
          </select>

          <input type="text" placeholder="Search by course number or Tutor Name" value={search} onChange={(event) => setSearch(event.target.value)}/>
          <button onClick={() => setSearchButton(search)}>Search</button>
        </div>
        
      </div>

      {tutorList}
    </div>
  );
}

export default SearchPage;