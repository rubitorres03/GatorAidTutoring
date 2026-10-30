import { useEffect, useState } from "react";

function SearchPage() {
  
  // Note for Category: We need to change it to Subject
  // just so it's more clear specifically in the backend
  // it will be category for now to Match

  // From validateListingSearch these are our parameters
  // const allowedParams = ["search", "category"];
  const [search, setSearch] = useState("");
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
          search: search.trim(),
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
  }, [search, category]);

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
      <div key={listing.id}>
        <h2>{listing.title}</h2>
        <p>{listing.description}</p>
        <p>Category: {listing.category}</p>
        <p>${listing.price}</p>
      </div>
    ));
  }

  return (
    <div>
      <h1>Listings</h1>

      <input type="text" placeholder="Search for Tutor" value={search} onChange={(event) => setSearch(event.target.value)}/>

      <div className="category-list">
        {categories.map((item) => (
          <label key={item}>
            <input type="checkbox" checked={category === item} onChange={() => setCategory(item)}/>
            {item || "All Categories"}
          </label>
        ))}
      </div>

      {tutorList}
    </div>
  );
}

export default SearchPage;