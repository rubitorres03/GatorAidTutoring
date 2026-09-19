import { BrowserRouter, Routes, Route } from "react-router-dom";
import TeamPage from "./pages/TeamPage";
import AboutRubi from "./pages/AboutRubi";
import AboutDaniel from "./pages/AboutDaniel";
import AboutLucien from "./pages/AboutLucien";
import AboutAllie from "./pages/AboutAllie";
import AboutJohn from "./pages/AboutJohn";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<TeamPage />} />
        <Route path="/rubi" element={<AboutRubi />} />
        <Route path="/daniel" element={<AboutDaniel />} />
        <Route path="/lucien" element={<AboutLucien />} />
        <Route path="/allie" element={<AboutAllie />} />
        <Route path="/john" element={<AboutJohn />} />
        <Route path="/taylor" element={<AboutTaylor />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
