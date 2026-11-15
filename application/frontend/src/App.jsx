import { BrowserRouter, Routes, Route } from "react-router-dom";

import HomePage from "./pages/HomePage";
import TeamPage from "./pages/TeamPage";
import AboutPage from "./pages/AboutPage";
import BackendTest from "./pages/BackendTest";
import SearchPage from "./pages/SearchPage";
import StudentDashboard from "./pages/StudentDashboard";
import TopBar from "./components/TopBar";
import ProfilePage from "./pages/ProfilePage";

function App() {
  return (
    <BrowserRouter>
      <TopBar />

      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/team" element={<TeamPage />} />
        <Route path="/about/:name" element={<AboutPage />} />
        <Route path="/backend" element={<BackendTest />} />
        <Route path="/listings" element={<SearchPage />} />
        <Route path="/student-dashboard" element={<StudentDashboard />} />
        <Route path="/profile" element={<ProfilePage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;