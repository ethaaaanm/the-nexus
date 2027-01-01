import React, { useCallback, useEffect, useRef, useState } from "react";
import { NavLink, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebaseConfig";
import { logOut } from "../auth/scorekeeper";
import SeasonPicker from "../league/SeasonPicker";
import { useSeasons } from "../league/useSeasons";
import GamesTab from "./GamesTab";
import PlayersTab from "./PlayersTab";
import NewsTab from "./NewsTab";
import SeasonTab from "./SeasonTab";
import "./admin.css";

const LISTS = ["teams", "schedule", "players", "announcements"];
const TABS = [["games", "Games"], ["players", "Players"], ["news", "News"], ["seasons", "Seasons"]];

const fetchList = async (name) => {
  const snapshot = await getDocs(collection(db, name));
  return snapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id }));
};

const AdminPage = () => {
  const { seasons, season, pickSeason, reload: reloadSeasons } = useSeasons();
  const [data, setData] = useState(null);
  const [notice, setNotice] = useState(null);
  const unsaved = useRef(false);
  const onNews = useLocation().pathname.endsWith("/news");

  const reload = useCallback(async (names) => {
    const lists = await Promise.all(names.map(fetchList));
    setData((previous) => ({ ...previous, ...Object.fromEntries(names.map((name, index) => [name, lists[index]])) }));
  }, []);

  useEffect(() => {
    reload(LISTS).catch((error) => {
      console.error("Error loading the admin page:", error);
      setNotice({ text: "Couldn't load the league. Refresh to try again.", failed: true });
    });
  }, [reload]);

  useEffect(() => {
    if (!notice || notice.failed) return undefined;
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    const warn = (event) => { if (unsaved.current) event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  /** Runs a change, then reloads the lists it touched. True if it was saved. */
  const save = async (change, lists, message) => {
    setNotice(null);
    try {
      await change();
    } catch (error) {
      console.error("Error saving:", error);
      setNotice({ text: "That wasn't saved. Check your internet and try again.", failed: true });
      return false;
    }
    unsaved.current = false;
    setNotice({ text: message });
    try {
      await Promise.all([reload(lists.filter((name) => name !== "seasons")), lists.includes("seasons") && reloadSeasons()]);
    } catch (error) {
      console.error("Error reloading:", error);
      setNotice({ text: "Saved, but the list couldn't update. Refresh to see it.", failed: true });
    }
    return true;
  };

  const setUnsaved = useCallback((value) => { unsaved.current = value; }, []);
  /** True if it's fine to close what's open. */
  const canLeave = () => {
    if (unsaved.current && !window.confirm("You have changes that aren't saved. Leave without saving?")) return false;
    unsaved.current = false;
    return true;
  };

  const ready = data && season;
  const shared = { ...data, seasons, season, save, setUnsaved, canLeave };
  const changeSeason = (year) => { if (canLeave()) pickSeason(year); };

  return (
    <main className="wrap page admin">
      <div className="admin-top">
        <h1>Scorekeepers</h1>
        <button className="text-button" onClick={() => canLeave() && logOut()}>Log out</button>
      </div>
      <div className="admin-bar">
        <nav aria-label="Admin">
          {TABS.map(([path, name]) => (
            <NavLink key={path} to={`/admin/${path}`} onClick={(event) => { if (!canLeave()) event.preventDefault(); }}>{name}</NavLink>
          ))}
        </nav>
        {season && !onNews && <SeasonPicker seasons={seasons} season={season} onPick={changeSeason} />}
      </div>
      {!ready && !notice && <p className="empty">Loading the league…</p>}
      {ready && (
        <Routes>
          <Route path="games" element={<GamesTab key={season.year} {...shared} />} />
          <Route path="players" element={<PlayersTab key={season.year} {...shared} />} />
          <Route path="news" element={<NewsTab {...shared} />} />
          <Route path="seasons" element={<SeasonTab key={season.year} {...shared} pickSeason={pickSeason} />} />
          <Route path="*" element={<Navigate to="/admin/games" replace />} />
        </Routes>
      )}
      <div className="admin-notice" role="status">
        {notice && <p className={notice.failed ? "failed" : ""}>{notice.text}</p>}
      </div>
    </main>
  );
};

export default AdminPage;
