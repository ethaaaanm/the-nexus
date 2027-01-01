import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Home from "./home/Home";
import StatsPage from "./stats/Stats";
import AboutPage from "./about/About";
import ErrorPage from "./misc/404"
import SubmittedPage from "./misc/Submitted";
import TopNavBar from "./components/TopNavBar";
import Footer from "./components/Footer";
import LegacyBar from "./components/LegacyBar";

import "./App.css";
import "./res/styles/global.css";

function App() {
  return (
    <Router basename={process.env.PUBLIC_URL}>
      <LegacyBar />
      <TopNavBar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/stats" element={<StatsPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/submitted" element={<SubmittedPage />} />
        <Route path="*" element={<ErrorPage />} />
      </Routes>
      <Footer />
    </Router>
  );
}

export default App;