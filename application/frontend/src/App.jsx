import { BrowserRouter, Routes, Route } from "react-router-dom";
import TeamPage from "./pages/TeamPage";
import AboutPage from "./pages/AboutPage";
import BackendTest from "./pages/BackendTest";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<TeamPage />} />
        <Route path="/about/:name" element={<AboutPage />} />
        <Route path="/backend" element={<BackendTest />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;