import { BrowserRouter, Routes, Route } from "react-router-dom";
import TeamPage from "./pages/TeamPage";
import AboutRubi from "./pages/AboutRubi";
import AboutDaniel from "./pages/AboutDaniel";
import AboutLucien from "./pages/AboutLucien";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<TeamPage />} />
        <Route path="/rubi" element={<AboutRubi />} />
        <Route path="/daniel" element={<AboutDaniel />} />
        <Route path="/lucien" element={<AboutLucien />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;