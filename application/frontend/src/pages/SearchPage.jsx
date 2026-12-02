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
  const [modality, setModality] = useState([]);
  const [availability, setAvailability] = useState([]);
  const [department, setDepartment] = useState([]);

  // Must match DEPARTMENT.department_name in the database (see backend/db/mockdata.sql)
  const departmentOptions = ["Computer Science", "Economics", "English", "Mathematics", "Physics"];
  const modalityOptions = ["In Person", "Online"];
  const availabilityOptions = ["Monday", "Tuesday", "Wednesday","Thursday", "Friday", "Saturday", "Sunday"];
  const days = { Monday: "M", Tuesday: "T", Wednesday: "W", Thursday: "TH", Friday: "F", Saturday: "ST", Sunday: "S"};

  function clearFilters() {
    setDepartment([]);
    setModality([]);
    setAvailability([]);
  }

  function singleDay(day) {
    return days[day] || day;
  }

  // Current List
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function toggleFilters(value, setter) {
    setter((current) => {
      if (current.includes(value)) {
        return current.filter((item) => item !== value);
      } else {
        return [...current, value];
      }
    });
  }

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
  }, [currentSearch]);

  const normalizedSearch = currentSearch.trim().toLowerCase();

    // searches anywhere in the tutor's name/major/bio/dept

    const matchingTutors = tutors.filter((tutor) => {
    const tutorText = `${tutor.name} ${tutor.major} ${tutor.bio} ${tutor.department}`.toLowerCase();

    const matchesText = !normalizedSearch || tutorText.includes(normalizedSearch);
    const matchesDepartment = department.length === 0 || department.includes(tutor.department || tutor.major);
    const matchesModality = modality.length === 0 || modality.includes(tutor.modality) || tutor.modality === "Both";
    const matchesAvailability = availability.length === 0 ||availability.some((day) => tutor.availability?.includes(day));

    return (matchesText && matchesDepartment && matchesModality && matchesAvailability);
  });

  let tutorList;

 const listingCards = listings.filter((listing) =>
    (department.length === 0 || department.includes(listing.department)) &&
    (modality.length === 0 || modality.includes(listing.modality || listing.session_modality) || (listing.modality || listing.session_modality) === "Both") &&
    (availability.length === 0 || availability.some((day) => listing.availability?.includes(day))))
    .map((listing) => (
      
    <Link to={`/listings/${listing.id}`} className="tutor-card-link" key={`listing-${listing.id}`}>
      <article className="tutor-container">

        <div className="tutor-card-header">
          <small>GATORAID | TUTOR LISTING</small>
          <h2>{listing.title}</h2>

          {listing.course && (
            <p>{listing.course} | {listing.courseName}</p>
          )}
        </div>
        
        <div className="tutor-card-body">
          <div className="tutor-card-content">
            <div>
              <p><strong>Tutor:</strong> {listing.tutorName}</p>
              <p>{listing.description}</p>
            </div>

            <div className="tutor-details">
              <p><strong>Department:</strong> {listing.department || "Not specified"}</p>
              <p><strong>Modality:</strong> {listing.modality || listing.session_modality || "Not specified"}</p>

              <div className="tutor-availability">
                <strong>Available Days:</strong>

                <div className="tutor-days">
                  {Array.isArray(listing.availability) && listing.availability.length > 0 ? (
                    listing.availability.map((day, index) => (
                      <span key={index} className="tutor-day" title={day}>{singleDay(day)}</span>
                    ))
                  ) : (
                    <span>Not specified</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <span className="tutor-card-action">Explore Listing →</span>
        </div>
      </article>
    </Link>
  ));

  const tutorCards = matchingTutors.map((tutor) => (
    <Link to={`/tutors/${tutor.id}`} className="tutor-card-link" key={`tutor-${tutor.id}`}>
      <article className="tutor-container">

        <div className="tutor-card-header">
          <small>GATORAID | TUTOR PROFILE</small>
          <h2>{tutor.name}</h2>
          <p>{tutor.major}</p>
        </div>

        <div className="tutor-card-body">
          <div className="tutor-card-content">
            <div>
              <p><strong>Tutor:</strong> {tutor.name}</p>
              <p>{tutor.bio}</p>
            </div>

            <div className="tutor-details">
              <p><strong>Department:</strong> {tutor.department || tutor.major || "Not specified"}</p>
              <p><strong>Modality:</strong> {tutor.modality || "Not specified"}</p>

              <div className="tutor-availability">
                <strong>Available Days:</strong>

                <div className="tutor-days">
                  {tutor.availability?.length > 0 ? (
                    tutor.availability.map((day) => (
                      <span key={day} className="tutor-day" title={day}>{singleDay(day)}</span>
                    ))
                  ) : (
                    <span>Not specified</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <span className="tutor-card-action">View Tutor Profile →</span>
        </div>


      </article>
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
    <main className="explore-page">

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

          <input
            type="text"
            placeholder="Search by course number or tutor name"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <button onClick={() => updateSearch(search)}>
            Search
          </button>
        </div>
      </div>

      <div className="explore-layout">

        <aside className="filter-section">
          <h2>Filter Tutors</h2>

          <button type="button" onClick={clearFilters}>
            Clear Filters
          </button>

          <div className="filter-items">

            <div className="filter-group">
              <h3>Department</h3>

              {departmentOptions.map((option) => (
                <label key={option}>
                  <input type="checkbox" checked={department.includes(option)} onChange={() => toggleFilters(option, setDepartment)}/>
                  {option}
                </label>
              ))}
            </div>

            <div className="filter-group">
              <h3>Modality</h3>

              {modalityOptions.map((option) => (
                <label key={option}>
                  <input type="checkbox" checked={modality.includes(option)} onChange={() => toggleFilters(option, setModality)}/>
                  {option}
                </label>
              ))}
            </div>

            <div className="filter-group">
              <h3>Availability</h3>

              {availabilityOptions.map((option) => (
                <label key={option}>
                  <input type="checkbox" checked={availability.includes(option)} onChange={() => toggleFilters(option, setAvailability)} />
                  {option}
                </label>
              ))}
            </div>

          </div>
        </aside>

        <section className="explore-results">
          <h2>Search Results</h2>
          {tutorList}
        </section>

      </div>

    </main>
  );

}

export default SearchPage
