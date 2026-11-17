import { useState } from "react";
import { NavLink } from "react-router-dom";
import "../stylesheet/TopBar.css";

function TopBar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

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
