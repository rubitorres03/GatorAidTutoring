import {useState} from "react";
import "../stylesheet/Dashboard.css";
import { Link } from "react-router-dom";
import AvailabilityManager from "../components/AvailabilityManager";
import MessagePage from "./MessagePage";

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

                {activeView === "student" && (<div className="dashboard-action-grid">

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

                {activeView === "tutor" && (
                    <div className="dashboard-action-grid">
                        <div className="dashboard-card create-listing-card">
                            <h3>Create a tutoring session</h3>
                            <p>Create a listing and share your knowledge with other SFSU students.</p>

                            <Link to="/listings/new" className="dashboard-button">
                                Create Tutor Listing
                            </Link>
                        </div>
                    </div>
                )}
                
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
                            <div className="session-stat">
                                <span className="session-count">0</span>
                                <span className="session-label">
                                    Upcoming Sessions
                                </span>
                            </div>

                            <div className="session-stat">
                                <span className="session-count">0</span>

                                {activeView === "student" && (
                                    <span className="session-label">
                                        Pending Requests
                                    </span>
                                )}

                                {activeView === "tutor" && (
                                    <span className="session-label">
                                        Pending Student Requests
                                    </span>
                                )}
                            </div>
                        </div>

                        <p>Your tutoring sessions will appear here.</p>
                        <Link to="/calendarpage" className="dashboard-link">
                            View My Calendar
                        </Link>
                    </div>

                    <div className="dashboard-card profile-card">

                        <div className="profile-card-heading">
                            <h3>My Profile</h3>
                        </div>

                        <p>Manage your personal and academic information.</p>

                        <Link to="/profile" className="manage-profile-button">
                            <span>Manage Profile</span>
                            <span aria-hidden="true">→</span>
                        </Link>
                    </div>
                </div>

                <section className="dashboard-card dashboard-messages">
                    <MessagePage key={activeView} mode={activeView}embedded={true}/>
                </section>

                {activeView === "tutor" && (
                    <AvailabilityManager />
                )}

            </section>
        </main>
    );
}
export default Dashboard;