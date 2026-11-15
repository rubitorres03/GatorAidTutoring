import { NavLink } from "react-router-dom";
import "../stylesheet/TopBar.css";

function TopBar() {
  return (
    // The setup for the unorder list is based off 
    // geek for geeks
    <nav className="top-bar">
      <div className="top-bar-content">
        <NavLink to="/" className="brand">
          Gator<span>Aid</span>
        </NavLink>

        <ul className="navigation">
          <li>
            <NavLink to="/" end>Home</NavLink>
          </li>

          <li>
            <NavLink to="/listings">Explore</NavLink>
          </li>

          <li>
            <NavLink to="/student-dashboard">Dashboard</NavLink>
          </li>

          <li>
            <NavLink to="/team">About Us</NavLink>
          </li>

          <li className="profile">
            <NavLink to="/profile">Profile</NavLink>
          </li>

          


        </ul>
      </div>
    </nav>
  );
}

export default TopBar;