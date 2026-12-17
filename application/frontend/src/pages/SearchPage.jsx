import Loading from "../components/Loading";
import DepartmentFilter from "../components/DepartmentFilter";
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import "../stylesheet/SearchPage.css";
import { formatDate, getToday, toMinutes } from "../utils/formatDateTime";
import { addDays, expandOccurrences } from "../utils/listingAvailability";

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

function TutorPicture({ name, picture, hideName = false }) {
  const [failedPicture, setFailedPicture] = useState("");
  return (
    <div className="search-tutor-picture">
      <div className="search-tutor-avatar">
        {picture && failedPicture !== picture && <img src={picture} alt="" onError={() => setFailedPicture(picture)} />}
        {(!picture || failedPicture === picture) && <span>{(name || "?").charAt(0).toUpperCase()}</span>}
      </div>
      {!hideName && <div><small>Tutor</small><strong>{name}</strong></div>}
    </div>
  );
}

function normalizeDate(date) {
  if (!date) {
    return "";
  }
  const parts = date.split("/");
  if (parts.length === 3) {
    return `${parts[2]}-${parts[0]}-${parts[1]}`;
  }
  return date.slice(0, 10);
}

function getGeneralDates(rows, blocked) {
  const today = getToday();
  const end = addDays(today, 13);
  const now = new Date();
  const minutes = now.getHours() * 60 + now.getMinutes();
  const dates = new Set();
  for (const row of rows) {
    const slot = { startDate: normalizeDate(row.start_date), endDate: normalizeDate(row.end_date), recurrence: row.recurrence };
    for (const date of expandOccurrences(slot, today, end, blocked)) {
      if (date !== today || toMinutes(row.end_time) > minutes) {
        dates.add(date);
      }
    }
  }
  return [...dates].sort();
}

function SearchAvailability({ dates, days, singleDay, general, blockedDatesUnavailable }) {
  let label = "Available Days:";
  let badges = <DayBadges days={days} singleDay={singleDay} />;
  if (dates === undefined) {
    label = "Available Dates:";
    badges = <span>Loading dates...</span>;
  } else if (Array.isArray(dates)) {
    label = "Available Dates (next 14 days):";
    if (general) {
      label = "General Availability (next 14 days):";
    }
    badges = <span>No upcoming dates</span>;
    if (dates.length) {
      badges = dates.map((date) => <span key={date} className="tutor-day">{formatDate(date, { weekday: "short", month: "short", day: "numeric" })}</span>);
    }
  }
  if (general && dates === null) {
    label = "General Availability:";
    badges = <span>Unable to load dates</span>;
  }
  return (
    <div className="tutor-availability search-card-availability">
      <strong>{label}</strong>
      <div className="tutor-days">{badges}</div>
      {general && Array.isArray(dates)}
    </div>
  );
}

function SearchPage() {

  const [searchParams, setSearchParams] = useSearchParams();

  // The search text and course come from the URL, so the home page and
  // links can open this page already searched
  const currentSearch = (searchParams.get("search") || "").trim().slice(0, SEARCH_MAX);
  const currentCourse = searchParams.get("course") || "";

  const [search, setSearch] = useState(currentSearch);
  const requestedType = searchParams.get("type");
  const searchType = ["listings", "tutors"].includes(requestedType)
    ? requestedType : "all";

  function setSearchType(value) {
    setSearchParams((current) => {
      const params = new URLSearchParams(current);
      if (value === "all") params.delete("type");
      else params.set("type", value);
      return params;
    });
  }
  // filters for tutoring preferences
  const modality = useMemo(
    () => searchParams.getAll("modality"),
    [searchParams]
  );
  const setModality = (value) => updateFilter("modality", value);
  const availability = useMemo(
    () => searchParams.getAll("availability"),
    [searchParams]
  );
  const setAvailability = (value) => updateFilter("availability", value);
  // Department names (e.g. Computer Science for CSC), sent to the API's
  // department filter
  const department = useMemo(
    () => searchParams.getAll("department"),
    [searchParams]
  );
  const setDepartment = (value) => updateFilter("department", value);
  const modalityOptions = ["In Person", "Online"];
  const availabilityOptions = ["Monday", "Tuesday", "Wednesday","Thursday", "Friday", "Saturday", "Sunday"];
  const days = { Monday: "M", Tuesday: "T", Wednesday: "W", Thursday: "TH", Friday: "F", Saturday: "ST", Sunday: "S"};

  function updateFilter(name, value) {
    setSearchParams((current) => {
      const params = new URLSearchParams(current);
      const previous = params.getAll(name);
      const next = typeof value === "function"
        ? value(previous) : value;

      params.delete(name);
      next.forEach((item) => params.append(name, item));
      return params;
    });
  }

  function clearFilters() {
    setSearchParams((current) => {
      const params = new URLSearchParams(current);
      ["department", "modality", "availability", "course"].forEach(
        (name) => params.delete(name)
      );
      return params;
    });
  }

  function singleDay(day) {
    return days[day] || day;
  }

  // Current results
  const [listings, setListings] = useState([]);
  const [tutors, setTutors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [listingDetails, setListingDetails] = useState({});
  const [tutorDates, setTutorDates] = useState({});
  const [blockedDatesUnavailable, setBlockedDatesUnavailable] = useState(false);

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
    const params = new URLSearchParams(searchParams);

    if (nextSearch.trim()) {
      params.set("search", nextSearch.trim());
    } else {
      params.delete("search");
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
      if (currentSearch.trim()) {
        parameters.set("search", currentSearch.trim());
      }
      if (currentCourse.trim()) {
        parameters.set("course", currentCourse.trim());
      }
      if (department.length) {
        parameters.set("department", department.join(","));
      }
      if (modality.length) {
        parameters.set("modality", modality.join(","));
      }
      if (availability.length) {
        parameters.set("availability", availability.join(","));
      }

      try {
        const [listingResults, tutorResults] = await Promise.all([
          searchType !== "tutors" ? fetchResults("/api/listings", parameters) : [],
          searchType !== "listings" ? fetchResults("/api/tutors", parameters) : [],
        ]);

        setListingDetails({});
        setTutorDates({});
        setBlockedDatesUnavailable(false);
        setListings(listingResults);
        setTutors(tutorResults);
      } catch (error) {
        if (error.name === "AbortError") {
          return;
        }
        setError(error.message);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadResults();

    return () => controller.abort();
  }, [currentSearch, currentCourse, searchType, department, modality, availability, retryCount]);

  useEffect(() => {
    const controller = new AbortController();
    const profiles = new Map();

    async function read(path) {
      try {
        const response = await fetch(path, { signal: controller.signal });
        if (response.ok) {
          return await response.json();
        }
      } catch (error) {
        if (error.name === "AbortError") {
          return null;
        }
      }
      return null;
    }

    async function getTutor(id) {
      const key = String(id);
      if (!profiles.has(key)) {
        profiles.set(key, read(`/api/tutors/${key}`));
      }
      return profiles.get(key);
    }

    async function loadListingDetails(listing, today, lastDate) {
      const sessionRequest = read(`/api/listings/${listing.id}/sessions`);
      const detail = await read(`/api/listings/${listing.id}`);
      let tutor = null;
      if (detail && detail.tutorId && !controller.signal.aborted) {
        tutor = await getTutor(detail.tutorId);
      }
      const sessions = await sessionRequest;
      let dates = null;
      if (Array.isArray(sessions)) {
        dates = [...new Set(sessions.filter((session) => !session.is_booked && !session.is_full && session.session_date >= today && session.session_date <= lastDate).map((session) => session.session_date))].sort();
      }
      if (!controller.signal.aborted) {
        setListingDetails((current) => ({ ...current, [listing.id]: { tutor, dates } }));
      }
    }

    async function loadTutorDates(tutor, blocked) {
      const profile = await getTutor(tutor.account_id);
      let dates = null;
      if (profile && Array.isArray(profile.availability)) {
        dates = getGeneralDates(profile.availability, blocked);
      }
      if (!controller.signal.aborted) {
        setTutorDates((current) => ({ ...current, [tutor.account_id]: dates }));
      }
    }

    async function loadCardDetails() {
      const today = getToday();
      const lastDate = addDays(today, 13);
      for (const listing of listings) {
        loadListingDetails(listing, today, lastDate);
      }

      if (!tutors.length || controller.signal.aborted) {
        return;
      }
      const blockedRows = await read("/api/listings/blocked-dates");
      if (controller.signal.aborted) {
        return;
      }
      let blocked = new Set();
      if (Array.isArray(blockedRows)) {
        blocked = new Set(blockedRows.map((row) => row.blocked_date));
      }
      setBlockedDatesUnavailable(!Array.isArray(blockedRows));
      for (const tutor of tutors) {
        loadTutorDates(tutor, blocked);
      }
    }

    loadCardDetails();
    return () => controller.abort();
  }, [listings, tutors]);

  let tutorList;

  const listingCards = listings.map((listing) => {
    const details = listingDetails[listing.id] || {};
    const tutor = details.tutor || {};
    return (
      <Link to={`/listings/${listing.id}`} state={{ returnSearch: searchParams.toString() }} className="tutor-card-link" key={`listing-${listing.id}`}>
      <span className="detail-type-pill">LISTING</span>
      <article className="tutor-container">

        <div className="tutor-card-header listing-card-header">
          <h2>{listing.title}</h2>
          <span className="tutor-card-action">Explore Listing</span>
        </div>

        {listing.course && (
          <div className="search-card-course"><strong>Course:</strong> {listing.course} | {listing.courseName}</div>
        )}
        
        <div className="tutor-card-body">
          <div className="tutor-card-content">
            <div>
              <TutorPicture name={listing.tutorName} picture={tutor.profile_thumbnail_url} />
              <p>{listing.description}</p>
            </div>

            <div className="tutor-details">
              <p><strong>Major:</strong> {tutor.major || "Not specified"}</p>
              <p><strong>Modality:</strong> {listing.modality || "Not specified"}</p>
            </div>
          </div>

          <SearchAvailability dates={details.dates} days={listing.available_days} singleDay={singleDay} />
        </div>
      </article>
      </Link>
    );
  });

  const tutorCards = tutors.map((tutor) => (
    <Link to={`/tutors/${tutor.account_id}`} className="tutor-card-link" key={`tutor-${tutor.account_id}`}>
      <span className="detail-type-pill">TUTOR</span>
      <article className="tutor-container">

        <div className="tutor-card-header listing-card-header">
          <h2>{tutor.name}</h2>
          <span className="tutor-card-action">View Tutor Profile</span>
        </div>

        <div className="tutor-card-body">
          <div className="tutor-card-content">
            <div>
              <TutorPicture name={tutor.name} picture={tutor.profile_thumbnail_url} hideName />
              <p>{tutor.tutor_profile_bio}</p>
            </div>

            <div className="tutor-details">
              <p><strong>Major:</strong> {tutor.major || "Not specified"}</p>
              <p><strong>Modality:</strong> {tutor.session_modality || "Not specified"}</p>
            </div>
          </div>

          <SearchAvailability dates={tutorDates[tutor.account_id]} days={tutor.available_days} singleDay={singleDay} general blockedDatesUnavailable={blockedDatesUnavailable} />
        </div>


      </article>
    </Link>
  ));


  const visibleCards = [...listingCards, ...tutorCards];

  if(loading) {
    tutorList = <Loading small />;
  } else if(error) {
    tutorList = (
      <div className="search-empty-state">
        <p role="alert">{error}</p>
        <button type="button" onClick={() => setRetryCount(count => count + 1)}>
          Try Again
        </button>
      </div>
    );
  } else if(visibleCards.length === 0) {
    tutorList = <div className="search-empty-state">
          <h3>No matching results</h3>
          <p>Try a different search term or remove some filters.</p>
          <button type="button" onClick={clearFilters}>
            Clear Filters
          </button>
        </div>;
  } else {
    tutorList = visibleCards;
  }

  return (
    <main className="explore-page">

      <div className="search-container">
        <h1>Find a Tutor</h1>
        <p>Explore peer tutors by subject, course or name.</p>

        {/* A form, so pressing Enter in the search bar runs the search */}
        <form
          className="search-items"
          onSubmit={(event) => {
            event.preventDefault();
            updateSearch(search);
          }}
        >
          <select
            aria-label="Search result type"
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
              aria-label="Search by course or tutor name"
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
          <h2>Filters</h2>

          <button type="button" onClick={clearFilters}>
            Clear Filters
          </button>

          <div className="filter-items">
            {currentCourse && (
              <div className="filter-group">
                <h3>Active Course</h3>
                <div className="search-card-course">
                  {currentCourse}
                </div>
              </div>
            )}

            <div className="filter-group">
              <h3>Department</h3>

              <DepartmentFilter value={department} onChange={setDepartment} />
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

        <section className="explore-results-panel" aria-labelledby="search-results-heading">
          <h2 id="search-results-heading">Search Results</h2>
          <p role="status" aria-live="polite">
            {!loading && !error
              ? `${visibleCards.length} matching ${visibleCards.length === 1 ? "result" : "results"}`
              : ""}
          </p>
          <div className="explore-results">
            {tutorList}
          </div>
        </section>

      </div>

    </main>
  );

}

export default SearchPage