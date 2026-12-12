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
import EditProfilePage from "./pages/EditProfilePage";
import LoginPage from "./pages/LoginPage";
import CreateListingPage from "./pages/CreateListingPage";
import MessagePage from "./pages/MessagePage";
import RateTutorPage from "./pages/RateTutorPage";
import TopBar from "./components/TopBar";
import Footer from "./components/Footer";
import TutorCreateTransition from "./components/TutorCreateTransition";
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
            <TopBar />

            {/* Keyed by account so every page reloads its data on login and logout */}
            <Routes key={accountId}>
                <Route path="/" element={<HomePage />} />
                <Route path="/team" element={<TeamPage />} />
                <Route path="/about/:name" element={<AboutPage />} />
                <Route path="/backend" element={<BackendTest />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/profile/edit" element={<EditProfilePage />} />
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
                    element={
                        <TutorCreateTransition>
                            <CreateTutorProfilePage />
                        </TutorCreateTransition>
                    }
                />
            </Routes>

            <Footer />
            
        </BrowserRouter>
    );
}

export default App;