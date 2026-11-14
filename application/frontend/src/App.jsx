import { BrowserRouter, Routes, Route } from "react-router-dom";
import TeamPage from "./pages/TeamPage";
import AboutPage from "./pages/AboutPage";
import BackendTest from "./pages/BackendTest";
import SearchPage from "./pages/SearchPage";
import ListingDetailsPage from "./pages/ListingDetailsPage";
import TopBar from "./components/TopBar";

function App() {
  return (
    <BrowserRouter>
      <TopBar />

      <Routes>
        <Route path="/" element={<SearchPage />} />
        <Route path="/team" element={<TeamPage />} />
        <Route path="/about/:name" element={<AboutPage />} />
        <Route path="/backend" element={<BackendTest />} />
        <Route path="/listings" element={<SearchPage />} />
        <Route path="/listings/:id" element={<ListingDetailsPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;