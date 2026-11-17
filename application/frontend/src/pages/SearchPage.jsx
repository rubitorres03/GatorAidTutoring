import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { tutors } from "../data/mockTutors";
import "../stylesheet/SearchPage.css";

// NOTE: For adding Courses check /data/courses.js

function SearchPage() {

  const [searchParams, setSearchParams] = useSearchParams();

  // This is used to connect with 
  const currentSearch = searchParams.get("search") || "";

  const [search, setSearch] = useState(currentSearch);
  const [searchType, setSearchType] = useState("all");
  // filters for tutoring preferences
  const [modality, setModality] = useState("");
  const [availability, setAvailability] = useState("");
  const [department, setDepartment] = useState("");

  // Must match DEPARTMENT.department_name in the database (see backend/db/mockdata.sql)
  const departmentOptions = ["", "Computer Science", "Economics", "English", "Mathematics", "Physics"];
  const modalityOptions = ["", "In Person", "Online", "Both"];
  const availabilityOptions = ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

  // Current List
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function updateSearch(nextSearch) {
    const params = new URLSearchParams();

    if (nextSearch.trim()) {
      params.set("search", nextSearch.trim());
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
          department,
          modality,
          availability,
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
  }, [currentSearch, department, modality, availability]);

  const normalizedSearch = currentSearch.trim().toLowerCase();

  // searches anywhere in the tutor's name/major/bio/dept
  const matchingTutors = tutors.filter((tutor) => {
    const tutorText = `
      ${tutor.name}
      ${tutor.major}
      ${tutor.bio}
      ${tutor.department}
    `.toLowerCase();

    const matchesText = !normalizedSearch || tutorText.includes(normalizedSearch);
    const matchesDepartment = !department || tutor.major === department;
    const matchesModality = !modality || tutor.modality === modality ||
      (modality !== "Both" && tutor.modality === "Both");
    const matchesAvailability = !availability || tutor.availability?.includes(availability);

    return matchesText && matchesDepartment && matchesModality && matchesAvailability;
  });

  let tutorList;

  const listingCards = listings.map((listing) => (
    <Link
      to={`/listings/${listing.id}`}
      className="tutor-card-link"
      key={`listing-${listing.id}`}
    >
      <fieldset className="tutor-container">
        <legend className="result-type">
          Listing
        </legend>
        <h2>{listing.title}</h2>
        <p>{listing.description}</p>
        <p>Tutor: {listing.tutorName}</p>

        {listing.course && (
          <p>Course: {listing.course} {listing.courseName}</p>
        )}
      </fieldset>
    </Link>
  ));

  const tutorCards = matchingTutors.map((tutor) => (
      <Link
          to={`/tutors/${tutor.id}`}
          className="tutor-card-link"
          key={`tutor-${tutor.id}`}
      >
        <fieldset className="tutor-container">
          <legend className="result-type">
            Tutor
          </legend>
          <h2>{tutor.name} {" "}
            <span className="tutor-major">
              [{tutor.major}]
            </span>
          </h2>
          <p>{tutor.bio}</p>
        </fieldset>
      </Link>
  ));

  const visibleCards = searchType === "tutors"
    ? tutorCards
    : searchType === "listings"
      ? listingCards
      : [...listingCards, ...tutorCards];

  if(searchType !== "tutors" && loading) {
    tutorList = <p>Loading...</p>;
  } else if(searchType !== "tutors" && error) {
    tutorList = <p>{error}</p>;
  } else if(visibleCards.length === 0) {
    tutorList = <p>No results found.</p>;
  } else {
    tutorList = visibleCards;
  }

  return (
    <div>

      <div className="search-container">
        <h1>Find a Tutor</h1>
        <p>Search for SFSU students who can help you succeed.</p>

        <div className="search-items">
          <select
            value={searchType}
            onChange={(event) => setSearchType(event.target.value)}
          >
            <option value="all">All</option>
            <option value="listings">Active Listings</option>
            <option value="tutors">Tutors</option>
          </select>

          <input type="text" placeholder="Search by course number or tutor name" value={search} onChange={(event) => setSearch(event.target.value)}/>
          <button onClick={() => updateSearch(search)}>Search</button>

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
