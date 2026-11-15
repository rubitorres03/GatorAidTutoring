import {useState} from "react";
import "../stylesheet/StudentDashboard.css";
import { Link } from "react-router-dom";

function StudentDashboard() {
    return (
        <main className="student-dashboard">

            <section className="dashboard-header">
            <h1>Student Dashboard</h1>
            <p>Welcome to your GatorAid dashboard!
                </p>
            </section>

            <section className="dashboard-section">
                <h2>My Dashboard</h2>

                <div className="dashboard-grid">

                    <div className="dashboard-card">
                        <h3>My Sessions</h3>
                    
                    <div className="session-info">
                        <p>Upcoming Sessions: 0</p>
                        <p>Pending Requests: 0</p>
                    </div>

                    <p>Your tutoring sessions will appear here.</p>
                </div>

                    <div className="dashboard-card">
                        <h3>Recent Messages</h3>

                        <p>No new messages.</p>
                        <Link to="/messages/new/1" className="dashboard-link">
                            Send a Message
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

                <div className="dashboard-bottom-grid">

                    <div className="dashboard-card find-tutor-card">
                        <h3>Looking for tutoring help?</h3>
                        <p>Find a tutor who can help you succeed 
                            in your SFSU courses.
                        </p>
                        <Link to="/listings" className="dashboard-button">
                            Find a Tutor
                        </Link>
                    </div>

                    <div className="dashboard-card create-listing-card">
                        <h3>Want to become a tutor?</h3>
                        <p>Create a listing and share your knowledge with other SFSU students.</p>

                        <Link to="/listings/new" className="dashboard-button">
                            Create Tutor Listing
                        </Link>
                    </div>
                    
                </div>
            </section>
        </main>
    );
}
export default StudentDashboard;
