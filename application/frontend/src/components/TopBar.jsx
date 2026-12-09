import { useState } from "react";
import { NavLink } from "react-router-dom";
import { setCurrentAccountId } from "../services/currentAccount";
import { useCurrentAccountId } from "../services/useCurrentAccountId";
import "../stylesheet/TopBar.css";

// Demo only (until real login exists): switch between a new student
// with no tutor profile and a tutor with sessions to manage. Ids are from mockdata.sql.
const DEMO_VIEWS = [
  { id: 10, label: "Student" },
  { id: 2, label: "Tutor" },
];

function TopBar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  const accountId = useCurrentAccountId();
  const isDemoView = DEMO_VIEWS.some((view) => view.id === accountId);

  function handleDemoChange(event) {
    setCurrentAccountId(Number(event.target.value));
    closeMenu();
  }

  return (
      <nav className="top-bar" aria-label="Main navigation">
        <div className="top-bar-content">
          <NavLink to="/" className="brand" onClick={closeMenu}>
            Gator<span>Aid</span>
          </NavLink>

          <button
              type="button"
              className="top-bar-menu-toggle"
              aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={menuOpen}
              aria-controls="primary-navigation"
              onClick={() => setMenuOpen((open) => !open)}
          >
            <span aria-hidden="true">{menuOpen ? "✕" : "☰"}</span>
          </button>

          <ul
              id="primary-navigation"
              className={`navigation${menuOpen ? " navigation-open" : ""}`}
          >
            <li><NavLink to="/" end onClick={closeMenu}>Home</NavLink></li>
            <li><NavLink to="/listings" onClick={closeMenu}>Explore</NavLink></li>
            <li><NavLink to="/team" onClick={closeMenu}>About Us</NavLink></li>
            <li className="rightSide">
              <label className="top-bar-demo">
                <span>Demo view</span>
                <select value={isDemoView ? accountId : ""} onChange={handleDemoChange}>
                  {!isDemoView && <option value="" disabled>Choose…</option>}
                  {DEMO_VIEWS.map((view) => (
                    <option key={view.id} value={view.id}>{view.label}</option>
                  ))}
                </select>
              </label>
              <NavLink to="/dashboard" onClick={closeMenu}>Dashboard</NavLink>
              <NavLink to="/profile" onClick={closeMenu}>Profile</NavLink>
              <NavLink to="/login" onClick={closeMenu}>Log In</NavLink>
            </li>
          </ul>
        </div>
      </nav>
  );
}

export default TopBar;
