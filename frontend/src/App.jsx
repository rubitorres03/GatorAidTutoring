import { BrowserRouter, Routes, Route } from "react-router-dom";
import TeamPage from "./pages/TeamPage";
import AboutRubi from "./pages/AboutRubi";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<TeamPage />} />
        <Route path="/rubi" element={<AboutRubi />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;