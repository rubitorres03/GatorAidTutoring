import { BrowserRouter, Routes, Route } from "react-router-dom";
import TeamPage from "./pages/TeamPage";
import AboutRubi from "./pages/AboutRubi";
import AboutDaniel from "./pages/AboutDaniel";
import AboutLucien from "./pages/AboutLucien";
import AboutAllie from "./pages/AboutAllie";
import AboutJohn from "./pages/AboutJohn";
import AboutTaylor from "./pages/AboutTaylor";
import AboutTanya from "./pages/AboutTanya";
import BackendTest from "./pages/BackendTest";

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
	      <Route path="/tanya" element={<AboutTanya />} />
        <Route path="/backend" element={<BackendTest />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
