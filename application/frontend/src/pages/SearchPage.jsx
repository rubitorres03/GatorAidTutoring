import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { categories } from "../data/categories";
import "../stylesheet/SearchPage.css";

function SearchPage() {

  const [searchParams, setSearchParams] = useSearchParams();

  // This is used to connect with 
  const currentSearch = searchParams.get("search") || "";
  const category = searchParams.get("category") || "";

  const [search, setSearch] = useState(currentSearch);

  // Current List
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function updateSearch(nextSearch, nextCategory) {
    const params = new URLSearchParams();

    if (nextSearch.trim()) {
      params.set("search", nextSearch.trim());
    }

    if (nextCategory) {
      params.set("category", nextCategory);
    }

    setSearchParams(params);
  }

  useEffect(() => {
    setSearch(currentSearch);
  }, [currentSearch]);

  useEffect(() => {
    async function loadListings() {
      setLoading(true);
      setError("");

      try {
        // This is using URLSearchParams, so basically
        // this will check both the category and what your searching via text
        // category is an option we click similar to the figma example
        const parameters = new URLSearchParams({
          search: currentSearch.trim(),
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
  }, [currentSearch, category]);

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
      </div>
    ));
  }

  return (
    <div>

      <div className="search-container">
        <h1>Find a Tutor</h1>
        <p>Search for SFSU students who can help you succeed.</p>

        <form className="search-items" onSubmit={(event) => {
          event.preventDefault();
          updateSearch(search, category);
        }}>
          <select value={category} onChange={(event) => updateSearch(currentSearch, event.target.value)}>
            <option value="">All Categories</option>
            
            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <input type="text" placeholder="Search by Course # or Tutor Name" value={search} onChange={(event) => setSearch(event.target.value)}/>
          <button type="submit">Search</button>
        </form>
      </div>

      {tutorList}
            
    </div>
  );
}

export default SearchPage;