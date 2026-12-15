import Loading from "../components/Loading";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import "../stylesheet/SearchPage.css";

// NOTE: For adding Courses check /data/courses.js

// Longest search text a user can type
const SEARCH_MAX = 40;

// The day badges on a card: the API gives day names Monday first
function DayBadges({ days, singleDay }) {
  if (!Array.isArray(days) || days.length === 0) {
    return <span>Not specified</span>;
  }

  return days.map((day) => (
    <span key={day} className="tutor-day" title={day}>{singleDay(day)}</span>
  ));
}

function SearchPage() {

  const [searchParams, setSearchParams] = useSearchParams();

  // The search text and course come from the URL, so the home page and
  // links can open this page already searched
  const currentSearch = (searchParams.get("search") || "").trim().slice(0, SEARCH_MAX);
  const currentCourse = searchParams.get("course") || "";

  const [search, setSearch] = useState(currentSearch);
  const [searchType, setSearchType] = useState("all");
  // filters for tutoring preferences
  const [modality, setModality] = useState([]);
  const [availability, setAvailability] = useState([]);
  const [department, setDepartment] = useState([]);

  const [departmentOptions, setDepartmentOptions] = useState([]);
  const [departmentLoading, setDepartmentLoading] = useState(true);
  const [departmentError, setDepartmentError] = useState("");
  const [departmentRetry, setDepartmentRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function loadDepartments() {
      setDepartmentLoading(true);
      setDepartmentError("");
      try {
        const response = await fetch("/api/departments", { signal: controller.signal });
        if (!response.ok) throw new Error("Unable to load departments.");
        const data = await response.json();
        if (!Array.isArray(data.departments)) throw new Error("Invalid department response.");
        if (!controller.signal.aborted) {
          setDepartmentOptions([...new Set(data.departments.map(row => row.department_name))]);
        }
      } catch (error) {
        if (!controller.signal.aborted) setDepartmentError("Unable to load departments.");
      } finally {
        if (!controller.signal.aborted) setDepartmentLoading(false);
      }
    }
    loadDepartments();
    return () => controller.abort();
  }, [departmentRetry]);
  const modalityOptions = ["In Person", "Online"];
  const availabilityOptions = ["Monday", "Tuesday", "Wednesday","Thursday", "Friday", "Saturday", "Sunday"];
  const days = { Monday: "M", Tuesday: "T", Wednesday: "W", Thursday: "TH", Friday: "F", Saturday: "ST", Sunday: "S"};

  function clearFilters() {
    setDepartment([]);
    setModality([]);
    setAvailability([]);
    setSearchType("all");
    setSearch("");
    setSearchParams(new URLSearchParams());
  }

  function singleDay(day) {
    return days[day] || day;
  }

  // Current results
  const [listings, setListings] = useState([]);
  const [tutors, setTutors] = useState([]);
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

  // The backend does all filtering. Checked boxes in one filter group are
  // sent as a comma-separated list and match any of them; different groups
  // must all match.
  useEffect(() => {
    const controller = new AbortController();

    async function fetchResults(path, parameters) {
      const response = await fetch(`${path}?${parameters}`, { signal: controller.signal });

      if (!response.ok) {
        throw new Error("Unable to load search results");
      }

      const data = await response.json();
      return data.results;
    }

    async function loadResults() {
      setLoading(true);
      setError("");

      const parameters = new URLSearchParams();
      if (currentSearch.trim()) parameters.set("search", currentSearch.trim());
      if (currentCourse.trim()) parameters.set("course", currentCourse.trim());
      if (department.length) parameters.set("department", department.join(","));
      if (modality.length) parameters.set("modality", modality.join(","));
      if (availability.length) parameters.set("availability", availability.join(","));

      try {
        const [listingResults, tutorResults] = await Promise.all([
          searchType !== "tutors" ? fetchResults("/api/listings", parameters) : [],
          searchType !== "listings" ? fetchResults("/api/tutors", parameters) : [],
        ]);

        setListings(listingResults);
        setTutors(tutorResults);
      } catch (error) {
        if (error.name === "AbortError") return;
        setError(error.message);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadResults();

    return () => controller.abort();
  }, [currentSearch, currentCourse, searchType, department, modality, availability]);

  let tutorList;

  const listingCards = listings.map((listing) => (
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
              <p><strong>Modality:</strong> {listing.modality || "Not specified"}</p>

              <div className="tutor-availability">
                <strong>Available Days:</strong>

                <div className="tutor-days">
                  <DayBadges days={listing.available_days} singleDay={singleDay} />
                </div>
              </div>
            </div>
          </div>

          <span className="tutor-card-action">Explore Listing →</span>
        </div>
      </article>
    </Link>
  ));

  const tutorCards = tutors.map((tutor) => (
    <Link to={`/tutors/${tutor.account_id}`} className="tutor-card-link" key={`tutor-${tutor.account_id}`}>
      <article className="tutor-container">

        <div className="tutor-card-header">
          <small>GATORAID | TUTOR PROFILE</small>
          <h2>{tutor.name}</h2>
          {tutor.major && <p>{tutor.major}</p>}
        </div>

        <div className="tutor-card-body">
          <div className="tutor-card-content">
            <div>
              <p><strong>Tutor:</strong> {tutor.name}</p>
              <p>{tutor.tutor_profile_bio}</p>
            </div>

            <div className="tutor-details">
              <p><strong>Major:</strong> {tutor.major || "Not specified"}</p>
              <p><strong>Modality:</strong> {tutor.session_modality || "Not specified"}</p>

              <div className="tutor-availability">
                <strong>Available Days:</strong>

                <div className="tutor-days">
                  <DayBadges days={tutor.available_days} singleDay={singleDay} />
                </div>
              </div>
            </div>
          </div>

          <span className="tutor-card-action">View Tutor Profile →</span>
        </div>


      </article>
    </Link>
  ));


  const visibleCards = [...listingCards, ...tutorCards];

  if(loading) {
    tutorList = <Loading small />;
  } else if(error) {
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

        {/* A form, so pressing Enter in the search bar runs the search */}
        <form
          className="search-items"
          onSubmit={(event) => {
            event.preventDefault();
            updateSearch(search);
          }}
        >
          <select
            value={searchType}
            onChange={(event) => setSearchType(event.target.value)}
          >
            <option value="all">All</option>
            <option value="listings">Active Listings</option>
            <option value="tutors">Tutors</option>
          </select>

          <div className="search-field">
            <input
              type="search"
              placeholder="Search by course number or tutor name"
              value={search}
              maxLength={SEARCH_MAX}
              onChange={(event) => setSearch(event.target.value)}
              autoFocus
            />
            <span className="search-char-count">
              {search.length}/{SEARCH_MAX}
            </span>
          </div>

          <button type="submit">
            Search
          </button>
        </form>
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

              {departmentLoading && <p role="status">Loading departments...</p>}
              {departmentError && <div role="alert">{departmentError} <button type="button" onClick={() => setDepartmentRetry(value => value + 1)}>Retry</button></div>}
              {!departmentLoading && !departmentError && departmentOptions.length === 0 && <p>No departments available.</p>}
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
