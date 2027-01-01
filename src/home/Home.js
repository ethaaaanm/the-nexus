import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebaseConfig";
import Banner from "./Banner";
import SeasonEnd from "./SeasonEnd";
import GameRow from "./GameRow";
import HypeVideo from "./HypeVideo";
import News, { newsDate } from "./News";
import Standings from "../components/Standings";
import SeasonPicker from "../league/SeasonPicker";
import { useSeasons } from "../league/useSeasons";
import { gamesInSeason, seasonFinished, upcomingGames, winner } from "../league/league";

const load = async (name) => {
  try {
    const snapshot = await getDocs(collection(db, name));
    return snapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id }));
  } catch (error) {
    console.error(`Error fetching ${name}:`, error);
    return [];
  }
};

const Results = ({ games, teams, year }) => {
  const [showAll, setShowAll] = useState(false);
  const comingUp = upcomingGames(games).slice(0, 3);
  const latest = games.filter((game) => winner(game) !== null).reverse().slice(0, 4);
  const rows = (list) => list.map((game) => <GameRow key={game.id} game={game} teams={teams} />);

  return (
    <>
      <div className="section-top">
        <h2 className="heading">{showAll ? `${year} games` : latest.length ? "Latest results" : "Schedule"}</h2>
        {games.length > 0 && (
          <button className="text-button" onClick={() => setShowAll(!showAll)}>
            {showAll ? "Latest results" : `All ${year} games`}
          </button>
        )}
      </div>
      {games.length === 0 && <p className="empty">No games scheduled yet.</p>}
      {showAll ? rows(games) : (
        <>
          {rows(latest)}
          {comingUp.length > 0 && latest.length > 0 && <h3 className="subheading">Coming up</h3>}
          {rows(comingUp)}
        </>
      )}
    </>
  );
};

const Home = () => {
  const { seasons, season, pickSeason } = useSeasons();
  const [teams, setTeams] = useState(null);
  const [allGames, setAllGames] = useState(null);
  const [news, setNews] = useState(null);

  useEffect(() => {
    load("teams").then(setTeams);
    load("schedule").then(setAllGames);
    load("announcements").then((items) => setNews(items.sort((a, b) => newsDate(b.date) - newsDate(a.date))));
  }, []);

  const ready = Boolean(season && teams && allGames);

  const games = ready ? gamesInSeason(allGames, season.year) : [];
  // The banner and trophy are always about the current season, whichever one is picked.
  const current = seasons.find((item) => item.current) ?? seasons[0];
  const currentGames = ready ? gamesInSeason(allGames, current.year) : [];

  return (
    <main>
      <Banner nextYear={seasonFinished(currentGames) && current.year + 1} />
      <div className="wrap page">
        <div className="columns">
          <section id="schedule" className="wide">
            {ready ? <Results key={season.year} games={games} teams={teams} year={season.year} /> : <p className="empty">Loading games…</p>}
          </section>
          <section id="standings" className="narrow">
            <div className="section-top">
              <h2 className="heading">Standings</h2>
              <SeasonPicker seasons={seasons} season={season} onPick={pickSeason} />
            </div>
            {ready && <Standings games={games} season={season} teams={teams} />}
            <p className="note"><Link className="text-button" to="/stats">See player stats</Link></p>
          </section>
        </div>
      </div>
      {ready && <SeasonEnd games={currentGames} season={current} teams={teams} />}
      {news && <div className="wrap page"><News items={news} /></div>}
      <section className="band">
        <div className="wrap">
          <div>
            <h2>Four sports. Four teams. One champion.</h2>
            <p>Friends, four sports, and a reason to play all summer long.</p>
            <Link to="/about#rules">See the rules for each sport</Link>
          </div>
          <HypeVideo />
        </div>
      </section>
    </main>
  );
};

export default Home;
