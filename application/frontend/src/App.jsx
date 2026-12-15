import { useEffect } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import CreateTutorProfilePage from "./pages/CreateTutorProfilePage";


import HomePage from "./pages/HomePage";
import TeamPage from "./pages/TeamPage";
import AboutPage from "./pages/AboutPage";
import BackendTest from "./pages/BackendTest";
import SearchPage from "./pages/SearchPage";
import Dashboard from "./pages/Dashboard";
import ProfilePage from "./pages/ProfilePage";
import LoginPage from "./pages/LoginPage";
import CreateListingPage from "./pages/CreateListingPage";
import MessagePage from "./pages/MessagePage";
import RateTutorPage from "./pages/RateTutorPage";
import TopBar from "./components/TopBar";
import Footer from "./components/Footer";

//import ParticleBackground from "./components/ParticleBackground";
import ListingDetailsPage from "./pages/ListingDetailsPage";
import TutorProfilePage from "./pages/TutorProfilePage";
import RegisterPage from "./pages/RegisterPage";
import CalendarPage from "./pages/CalendarPage";
import { useCurrentAccountId } from "./services/useCurrentAccountId";
import { watchServerSession } from "./services/currentAccount";

function App() {
    const accountId = useCurrentAccountId();

    // Match the stored account id to the server session on load and whenever
    // the user returns to this tab
    useEffect(() => watchServerSession(), []);

    return (
        <BrowserRouter>
            {/*<ParticleBackground />*/}
            <div
                className="university-project-banner"
                role="region"
                aria-label="SFSU Software Engineering Project, CSC 648/848, Fall 2026, Team 04"
            >
                <div className="project-banner-track" aria-hidden="true">
                    {[0, 1].map((copy) => (
                        <div className="project-banner-group" key={copy}>
                            <span>San Francisco State University</span>
                            <span className="project-banner-diamond">◆</span>
                            <span>Software Engineering Project</span>
                            <span className="project-banner-diamond">◆</span>
                            <span>CSC 648/848</span>
                            <span className="project-banner-diamond">◆</span>
                            <span>Fall 2026 · Team 04</span>
                            <span className="project-banner-diamond">◆</span>
                            <span>For Demonstration Purposes Only.</span>
                            <span className="project-banner-diamond">◆</span>
                        </div>
                    ))}
                </div>
            </div>
            <TopBar />

            {/* Keyed by account so every page reloads its data on login and logout */}
            <Routes key={accountId}>
                <Route path="/" element={<HomePage />} />
                <Route path="/team" element={<TeamPage />} />
                <Route path="/about/:name" element={<AboutPage />} />
                <Route path="/backend" element={<BackendTest />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/listings" element={<SearchPage />} />
                <Route path="/listings/:id" element={<ListingDetailsPage />} />
                <Route path="/sessions/:appointmentId/rate" element={<RateTutorPage />} />
                <Route path="/listings/new" element={<CreateListingPage />} />
                <Route path="/messages/new/:id" element={<MessagePage mode="student" />} />
                <Route path="/messages/reply/:id" element={<MessagePage mode="tutor" />} />
                <Route path="/tutors/:id" element={<TutorProfilePage />} />
                <Route path="/register" element={<RegisterPage/>} />
                <Route path="/calendarpage" element={<CalendarPage/>} />

                <Route
                    path="/profile/tutor/create"
                    element={<CreateTutorProfilePage />}
                />
            </Routes>

            <Footer />
            
        </BrowserRouter>
    );
}

export default App;
