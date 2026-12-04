import {useState} from "react";
import "../stylesheet/Dashboard.css";
import { Link } from "react-router-dom";
import AvailabilityManager from "../components/AvailabilityManager";

function Dashboard() {
    const [activeView, setActiveView] = useState("student");

    return (
        <main className="student-dashboard">

            <section className="dashboard-header">
            <h1>{activeView === "student" ? "Student Dashboard" : "Tutor Dashboard"}</h1>
            
            <p>Welcome to your GatorAid dashboard!</p>
            </section>

            <div className="profile-view-toggle">
                <button
                    type="button"
                    className={activeView === "student" ? "active" : ""}
                    onClick={() => setActiveView("student")}
                    aria-pressed={activeView === "student"}>
                    Student Dashboard
                </button>

                <button
                    type="button"
                    className={activeView === "tutor" ? "active" : ""}
                    onClick={() => setActiveView("tutor")}
                    aria-pressed={activeView === "tutor"}>
                    Tutor Dashboard
                </button>
            </div>

            <section className="dashboard-section">
                <h2>My Dashboard</h2>

                <div className="dashboard-grid">

                    <div className="dashboard-card">
                        <div className="dashboard-card-title">
                            <h3>My Sessions</h3>
                            {activeView === "tutor" && (
                                <Link
                                    to="/listings/new"
                                    className="add-session-link"
                                    aria-label="Create tutor listing"
                                    title="Create tutor listing">
                                </Link>
                            )}
                        </div>
                    
                    <div className="session-info">
                        <p>Upcoming Sessions: 0</p>
                        <p>{activeView === "student" ? 
                        "Pending requests: 0" : 
                        "Pending student requests: 0"}</p>
                    </div>

                    <p>Your tutoring sessions will appear here.</p>
                </div>

                    <div className="dashboard-card">
                        <h3>Recent Messages</h3>

                        <p>No new messages.</p>
                        <Link
                            to={
                                activeView === "student"
                                    ? "/messages/new/1"
                                    : "/messages/reply/1"
                            }
                            className="dashboard-link"
                        >
                            {activeView === "student"
                                ? "Send a Message"
                                : "View Message Inbox"}
                        </Link>
                    </div>

                    <div className="dashboard-card profile-card">
                        <h3>My Profile</h3>
                        <p>View and edit your student information.</p>
                        
                        <Link to="/profile" className="dashboard-link">
                            View My Profile
                        </Link>
                        
                    </div>

                </div>

                {activeView === "student" && (<div className="dashboard-bottom-grid">

                    <div className="dashboard-card find-tutor-card">
                        <h3>Looking for tutoring help?</h3>
                        <p>Find a tutor who can help you succeed 
                            in your SFSU courses.
                        </p>
                        <Link to="/listings" className="dashboard-button">
                            Find a Tutor
                        </Link>
                    </div>

                    {/* students apply for tutor profile first... listings come after. */}
                    <div className="dashboard-card tutor-application-card">
                        <h3>Want to become a tutor?</h3>
                        <p>Apply for a tutor profile and share your knowledge with other SFSU students.</p>

                        <Link to="/profile/tutor/create" className="dashboard-button">
                            Apply to Become a Tutor
                        </Link>
                    </div>

                </div>
                )}

                {activeView === "tutor" && (<>
                <div className="dashboard-bottom-grid">

                    <div className="dashboard-card create-listing-card">
                        <h3>Create a tutoring session</h3>
                        <p>Create a listing and share your knowledge with other SFSU students.</p>

                        <Link to="/listings/new" className="dashboard-button">
                            Create Tutor Listing
                        </Link>
                    </div>

                </div>
                <AvailabilityManager />
                </>)}
            </section>
        </main>
    );
}
export default Dashboard;