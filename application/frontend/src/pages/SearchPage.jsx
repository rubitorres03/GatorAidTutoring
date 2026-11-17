import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { courses } from "../data/courses";
import "../stylesheet/SearchPage.css";

// NOTE: For adding Courses check /data/courses.js

function SearchPage() {

  const [searchParams, setSearchParams] = useSearchParams();

  // This is used to connect with 
  const currentSearch = searchParams.get("search") || "";
  const course = searchParams.get("course") || "";

  const [search, setSearch] = useState(currentSearch);
  // filters for tutoring preferences
  const [modality, setModality] = useState("");
  const [availability, setAvailability] = useState("");
  const [department, setDepartment] = useState("");

  const departmentOptions = ["", "Computer Science", "Economics", "Mathematics", "Nursing", "Physics", "Psychology"];
  const modalityOptions = ["", "In Person", "Online", "Both"];
  const availabilityOptions = ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

  // Current List
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function updateSearch(nextSearch, nextCourse) {
    const params = new URLSearchParams();

    if (nextSearch.trim()) {
      params.set("search", nextSearch.trim());
    }

    if (nextCourse) {
      params.set("course", nextCourse);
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
        // this will check both the course and what your searching via text
        // course is an option we click similar to the figma example
        const parameters = new URLSearchParams({
          search: currentSearch.trim(),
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
  }, [currentSearch, course]);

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
      <Link
        to={`/listings/${listing.id}`}
        className="tutor-card-link"
        key={listing.id}
      >
        <div className="tutor-container" key={listing.id}>
          <h2>{listing.title}</h2>
          <p>{listing.description}</p>
          <p>Tutor: {listing.tutorName}</p>
          {listing.course && (
            <p>Course: {listing.course} – {listing.courseName}</p>
          )}
        </div>
      </Link>
    ));
  }

  return (
    <div>

      <div className="search-container">
        <h1>Find a Tutor</h1>
        <p>Search for SFSU students who can help you succeed.</p>

        <div className="search-items">
          <select value={course} onChange={(event) => updateSearch(search, event.target.value)}>
            <option value="">All Courses</option>

            {courses.filter((item) => item !== "").map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <input type="text" placeholder="Search by course number or Tutor Name" value={search} onChange={(event) => setSearch(event.target.value)}/>
          <button onClick={() => updateSearch(search, course)}>Search</button>

        </div>

        <div className="filter-section">
          <h2>Filter Tutors</h2>
        
        <div className ="filter-items">    
          <div className="filter-group">
            <label htmlFor="department-filter">Department</label>
            <select id="department-filter" value={department} onChange={(event) => setDepartment(event.target.value)}>
              {departmentOptions.map((option) => (
                <option key={option} value={option}>
                  {option || "All Departments"}
                </option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label htmlFor="modality-filter">Modality</label>
            <select id="modality-filter" value={modality} onChange={(event) => setModality(event.target.value)}>
              {modalityOptions.map((option) => (
                <option key={option} value={option}>
                  {option || "Any Modality"}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="availability-filter">Availability</label>
            <select id="availability-filter" value={availability} onChange={(event) => setAvailability(event.target.value)}>
              {availabilityOptions.map((option) => (
                <option key={option} value={option}>
                  {option || "Any Availability"}
                </option>
              ))}
            </select>
          </div>

          </div>
        </div>
      </div>

      {tutorList}
    </div>
  );
}

export default SearchPage