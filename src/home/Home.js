import React, { useEffect, useState } from "react";
import { Link } from 'react-router-dom';
import DateDropdown from "./DateDropdown";
import ScheduleItem from "./ScheduleItem";
import NewsItem from "./NewsItem";
import LeagueItem from "./LeagueItem";
import Standings from "../components/Standings";
import SeasonPicker from "../league/SeasonPicker";
import { useSeasons } from "../league/useSeasons";

import { gamesInSeason, monthsWithGames, playerTeam, rankScore, recordsAfterGames, shortStat } from "../league/league";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebaseConfig";

import HomeBannerDesktop from "../res/images/home_banner_desktop.png";
import HomeBannerMobile from "../res/images/home_banner_mobile.svg"
import Wordmark from "../res/images/wordmark.svg"

import "./home.css";


const PINNED_NEWS = [
  { title: "Subscribe to our Youtube", content: "Watch all your highlights on @TheNexus-League" },
  { title: "", content: "You're all caught up on the news of The Nexus!" },
];

const load = async (name) => {
  try {
    const snapshot = await getDocs(collection(db, name));
    return snapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id }));
  } catch (error) {
    console.error(`Error fetching ${name}:`, error);
    return [];
  }
};

const topPlayers = (players, sport, year) =>
  players
    .filter((player) => Object.keys(player.seasonAverages?.[year]?.[sport] ?? {}).length > 0)
    .map((player) => {
      const stats = player.seasonAverages[year][sport];
      return {
        playerName: player.playerName,
        teamID: playerTeam(player, year),
        score: rankScore(stats, sport),
        stats: Object.fromEntries(
          Object.entries(stats).map(([stat, value]) => [shortStat(stat), parseFloat(value) || 0])
        ),
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

/** This month if it has games, otherwise the last month that does. */
const defaultMonth = (months) => {
  const thisMonth = new Date().toLocaleString("en-US", { month: "long" });
  return months.includes(thisMonth) ? thisMonth : months[months.length - 1];
};

const Home = () => {
  const { seasons, season, pickSeason } = useSeasons();
  const [pickedMonth, setPickedMonth] = useState(null);
  const [teams, setTeams] = useState(null);
  const [news, setNews] = useState([]);
  const [allGames, setAllGames] = useState(null);
  const [players, setPlayers] = useState([]);

  useEffect(() => {
    window.scrollTo(0, 0);
    load("teams").then(setTeams);
    load("schedule").then(setAllGames);
    load("players").then(setPlayers);
    load("announcements").then((items) =>
      setNews([...items.sort((a, b) => new Date(b.date) - new Date(a.date)), ...PINNED_NEWS])
    );
  }, []);

  const loading = !season || !allGames;
  const games = loading ? [] : gamesInSeason(allGames, season.year);
  const records = recordsAfterGames(games);
  const months = monthsWithGames(games);
  const wholeSeason = `${season?.year} Season`;
  const selectedMonth = pickedMonth ?? defaultMonth(months) ?? wholeSeason;
  const filteredSchedule =
    selectedMonth === wholeSeason ? games : games.filter((game) => game.month === selectedMonth);

  const changeSeason = (year) => {
    setPickedMonth(null);
    pickSeason(year);
  };

  return (
    <div className="home-container">
      <div className="home-banner">
        <h5 className="home-banner-text">We strive to build a fun, welcoming, Christ-like community and create an excuse to hang out and play all summer long.</h5>
        <img className="home-banner-img desktop" src={HomeBannerDesktop} alt="Home Banner" />
        <img className="home-banner-img mobile" src={HomeBannerMobile} alt="Home Banner Mobile" />
        <div className="home-banner-mobile">
            <h5 className="home-banner-mobile-text">Welcome to</h5>
            <div className="home-banner-nexus-logo">
                <img src={Wordmark} alt="The Nexus Footer" />
            </div>
        </div>
        <div className="home-banner-button-row">
          <a href="https://forms.gle/z83x9zu8HueUa4Bs6" target="_blank" rel="noopener noreferrer" className="home-banner-button-link">
            <button className="home-register">REGISTER TODAY</button>
          </a>
          <Link to="/about" className="home-banner-button-link">
            <button className="home-learn-more"><p>LEARN MORE</p></button>
          </Link>
        </div>
      </div>
      <div className="home">
        <SeasonPicker seasons={seasons} season={season} onPick={changeSeason} />
        <div className="home-inner">
          {/* Top Left: News Section */}
          <div className="news-section">
            <h2>News</h2>
            {news.map((item, index) => (
              <NewsItem
                key={index}
                title={item.title}
                date={item.date}
                content={item.content}
                isLastItem={index >= news.length - 2}
              />
            ))}
          </div>

          {/* Top Right: Schedule Dropdown */}
          <div className="schedule-dropdown">
            <h3>Schedule</h3>
            <DateDropdown
              key={`${season?.year}-${loading}`}
              months={[...months, wholeSeason]}
              defaultMonth={loading ? "Loading" : selectedMonth}
              onMonthChange={setPickedMonth}
            />
          </div>

          {/* Bottom Right: Schedule Section */}
          <div className="schedule-section">
            {filteredSchedule.length > 0 ? (
              filteredSchedule.map((item) => (
                <ScheduleItem
                  key={item.id || item.sport + item.date}
                  game={item}
                  teams={teams}
                  records={records[item.id]}
                />
              ))
            ) : (
              <p>{loading ? "Loading" : "No games scheduled yet."}</p>
            )}
          </div>

          {/* Bottom Right: League Leaders Section */}
          <div className="league-section">
            <div className="league-header">
              <h3>League Leaders:</h3>
              <Link to="/stats" className="view-all-link">
                <button className="view-all"> View All </button>
              </Link>
            </div>
            <div className="current-record">
              {!loading && teams && <Standings games={games} season={season} teams={teams} />}
            </div>
            <div className="leaderboard">
              {["Ultimate Frisbee", "Basketball", "Softball", "Volleyball"].map((sport) => (
                <LeagueItem key={sport} sport={sport} teams={teams ?? []} topPlayers={topPlayers(players, sport, season?.year)} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;