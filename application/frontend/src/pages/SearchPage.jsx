import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { categories } from "../data/categories";
import "../stylesheet/SearchPage.css";

function SearchPage() {

  // From validateListingSearch these are our parameters
  // const allowedParams = ["search", "course"];
  const [search, setSearch] = useState("");
  const [searchButton, setSearchButton] = useState("");
  const [course, setCourse] = useState("");

  // Current List
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Here to easily add Courses
  // Each course is written as "<DEPT> <NUMBER>" and must match
  // a DEPARTMENT abbreviation + COURSE number in the DB.
  const courses = [
    "",
    "CSC 648",
    "MATH 226",
    "ECON 101",
  ];

  useEffect(() => {
    async function loadListings() {
      setLoading(true);
      setError("");

      try {
        // This is using URLSearchParams, so basically
        // this will check both the course and what your searching via text
        // course is an option we click similar to the figma example
        const parameters = new URLSearchParams({
          search: searchButton.trim(),
          course: course,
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
  }, [searchButton, course]);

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
        <p>Tutor: {listing.tutorName}</p>
        {listing.course && (
          <p>Course: {listing.course} – {listing.courseName}</p>
        )}
      </div>
    ));
  }

  return (
    <div>

      <div className="search-container">
        <h1>Find a Tutor</h1>
        <p>Search for SFSU students who can help you succeed.</p>

        <div className="search-items">
          <select value={course} onChange={(event) => setCourse(event.target.value)}>
            {courses.map((item) => (
              <option key={item} value={item}>
                {item || "All Courses"}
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

export default SearchPage