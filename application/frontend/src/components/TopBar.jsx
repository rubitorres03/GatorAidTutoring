import { useState } from "react";
import { NavLink } from "react-router-dom";
import { clearCurrentAccountId } from "../services/currentAccount";
import { useCurrentAccountId } from "../services/useCurrentAccountId";
import "../stylesheet/TopBar.css";

function TopBar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  const loggedIn = useCurrentAccountId() !== null;

  // Ends the server session, then forgets the account on this page even if
  // the server could not be reached, so the visitor is never stuck logged in
  async function handleLogout() {
    closeMenu();
    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    } catch {
      // Server unreachable: still log out locally
    }
    clearCurrentAccountId();
    // A full page load to the home page, so a page that needs an account
    // cannot redirect to the login page first, and no data from the
    // logged-out account stays in memory
    window.location.assign("/");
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
              {loggedIn ? (
                  <>
                    <NavLink to="/dashboard" onClick={closeMenu}>Dashboard</NavLink>
                    <NavLink to="/profile" onClick={closeMenu}>Profile</NavLink>
                    <button type="button" className="top-bar-logout" onClick={handleLogout}>
                      Log Out
                    </button>
                  </>
              ) : (
                  <NavLink to="/login" onClick={closeMenu}>Log In</NavLink>
              )}
            </li>
          </ul>
        </div>
      </nav>
  );
}

export default TopBar;
