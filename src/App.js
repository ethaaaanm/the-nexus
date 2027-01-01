import React from "react";
import { BrowserRouter as Router, Navigate, Routes, Route } from "react-router-dom";
import Home from "./home/Home";
import AdminPage from "./admin/Admin";
import StatsPage from "./stats/Stats";
import PlayersPage from "./players/Players";
import ProfilePage from "./players/Profile";
import AboutPage from "./about/About";
import ErrorPage from "./misc/404"
import SubmittedPage from "./misc/Submitted";
import ScorekeeperGate from "./auth/ScorekeeperGate";
import TopNavBar from "./components/TopNavBar";
import Footer from "./components/Footer";

import ScrollToPlace from "./components/ScrollToPlace";

import "./App.css";
import "./res/styles/global.css";
import "./res/styles/site.css";

function App() {
  return (
    <Router basename="/">
      <ScrollToPlace />
      <TopNavBar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/admin/*" element={<ScorekeeperGate><AdminPage /></ScorekeeperGate>} />
        <Route path="/players" element={<PlayersPage />} />
        <Route path="/players/:playerId" element={<ProfilePage />} />
        <Route path="/stats" element={<StatsPage />} />
        <Route path="/input-stats" element={<Navigate to="/admin" replace />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/submitted" element={<SubmittedPage />} />
        <Route path="*" element={<ErrorPage />} />
      </Routes>
      <Footer />
    </Router>
  );
}

export default App;