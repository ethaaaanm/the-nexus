import React, { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebaseConfig";
import SeasonPicker from "../league/SeasonPicker";
import { useSeasons } from "../league/useSeasons";
import { GAMES_PLAYED, STAT_FIELDS, gameDay, gamesInSeason, hasPlayed, playerTeam, rankScore, shortStat } from "../league/league";
import { sportIcons } from "../league/sportIcons";

const SPORTS = ["Softball", "Basketball", "Ultimate Frisbee", "Volleyball"];
const SEASON = "season";

const load = async (name) => {
  try {
    const snapshot = await getDocs(collection(db, name));
    return snapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id }));
  } catch (error) {
    console.error(`Error fetching ${name}:`, error);
    return [];
  }
};

/** The best value for a stat, and everyone who has it. Null if nobody scored. */
const leaderFor = (rows, stat) => {
  const best = Math.max(0, ...rows.map(({ stats }) => Number(stats[stat]) || 0));
  if (!best) return null;
  const names = rows.filter(({ stats }) => Number(stats[stat]) === best).map(({ player }) => player.playerName);
  return { best, names };
};

const hasText = (value) => value && value !== "-";

const Stats = () => {
  const { seasons, season: current, picked, pickSeason } = useSeasons();
  const [players, setPlayers] = useState(null);
  const [allTeams, setTeams] = useState([]);
  const [allGames, setAllGames] = useState([]);
  const [sport, setSport] = useState("Softball");
  const [teamId, setTeamId] = useState("ALL");
  const [gameId, setGameId] = useState(SEASON);

  useEffect(() => {
    load("players").then(setPlayers);
    load("schedule").then(setAllGames);
    load("teams").then(setTeams);
  }, []);

  const hasSeasonStats = (wanted) => (players ?? []).some((player) => Object.keys(player.seasonAverages?.[wanted] ?? {}).length > 0);
  const ready = Boolean(current && players);
  const latestWithStats = ready && !hasSeasonStats(current.year) ? seasons.find((item) => hasSeasonStats(item.year)) : undefined;
  // Opens on the current season, or the latest one with stats if none were kept.
  const season = !ready ? null : picked ? current : latestWithStats ?? current;
  const year = season?.year;
  const isSeason = gameId === SEASON;
  const teams = allTeams.filter(({ id }) => season?.teamIds?.includes(id));
  const games = season ? gamesInSeason(allGames, year).filter((game) => game.sport === sport) : [];
  const columns = isSeason ? [GAMES_PLAYED, ...STAT_FIELDS[sport]] : STAT_FIELDS[sport];

  const statsOf = (player) => (isSeason ? player.seasonAverages?.[year]?.[sport] : player.Stats?.[gameId]) ?? {};
  const rows = (ready ? players : [])
    .filter((player) => teamId === "ALL" || playerTeam(player, year) === teamId)
    .map((player) => ({ player, stats: statsOf(player) }))
    .filter(({ stats }) => (isSeason ? Object.keys(stats).length > 0 : hasPlayed(stats)))
    .sort((a, b) => rankScore(b.stats, sport) - rankScore(a.stats, sport));

  const openedOnOlder = ready && !picked && Boolean(latestWithStats);
  const otherYear = openedOnOlder ? undefined : latestWithStats?.year;
  const leaders = STAT_FIELDS[sport].map((stat) => [stat, leaderFor(rows, stat)]).filter(([, leader]) => leader);

  const show = (stat, value) => {
    const number = Number(value) || 0;
    return isSeason && stat !== GAMES_PLAYED ? number.toFixed(1) : Math.round(number);
  };
  const changeSeason = (next) => { setTeamId("ALL"); setGameId(SEASON); pickSeason(next); };
  const changeSport = (next) => { setGameId(SEASON); setSport(next); };

  return (
    <main className="wrap page stats-page">
      <h1>Player stats</h1>
      <div className="sport-tabs" role="group" aria-label="Sport">
        {SPORTS.map((name) => (
          <button key={name} className="sport-tab" aria-pressed={sport === name} onClick={() => changeSport(name)}>
            <img src={sportIcons[name]} alt="" />{name}
          </button>
        ))}
      </div>
      <div className="filters">
        {ready && <SeasonPicker seasons={seasons} season={season} onPick={changeSeason} />}
        <label className="field">Team
          <select value={teamId} onChange={(event) => setTeamId(event.target.value)}>
            <option value="ALL">All teams</option>
            {teams.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
          </select>
        </label>
        <label className="field">Games
          <select value={gameId} onChange={(event) => setGameId(event.target.value)}>
            <option value={SEASON}>{year ? `${year} season average` : "Season average"}</option>
            {games.map((game) => <option key={game.id} value={game.id}>{gameDay(game)}</option>)}
          </select>
        </label>
      </div>

      {openedOnOlder && (
        <p className="empty">Player stats weren't kept for {current.year}, so these are from {year}.</p>
      )}
      {!ready && <p className="empty">Loading stats…</p>}
      {ready && rows.length === 0 && (
        <p className="empty">
          {otherYear ? `Player stats weren't kept for ${year}. ` : "No stats recorded here yet."}
          {otherYear && <button className="text-button" onClick={() => changeSeason(otherYear)}>See {otherYear} stats</button>}
        </p>
      )}
      {leaders.length > 0 && (
        <section>
          <div className="section-top"><h2 className="heading">Leaders</h2></div>
          <dl className="leader-list">
            {leaders.map(([stat, { best, names }]) => (
              <div key={stat}>
                <dt>{stat.replace(/ \(.*/, "")}</dt>
                <dd className="big">{show(stat, best)}</dd>
                <dd className="who">{names[0]}</dd>
                {names.length > 1 && <dd className="tied">tied with {names.length - 1} {names.length === 2 ? "other" : "others"}</dd>}
              </div>
            ))}
          </dl>
        </section>
      )}
      {rows.length > 0 && (
        <section>
          <div className="section-top"><h2 className="heading">All players</h2></div>
          <div className="table-scroll">
            <table className="player-table">
              <thead>
                <tr>
                  <th scope="col"><span aria-label="Rank">#</span></th>
                  <th scope="col">Player</th>
                  {columns.map((stat) => <th key={stat} scope="col"><abbr title={stat.replace(/ \(.*/, "")} style={{ textDecoration: "none" }}>{shortStat(stat)}</abbr></th>)}
                </tr>
              </thead>
              <tbody>
                {rows.map(({ player, stats }, index) => (
                  <tr key={player.id}>
                    <td>{index + 1}</td>
                    <th scope="row">
                      {player.playerName}
                      <span>
                        {[
                          allTeams.find(({ id }) => id === playerTeam(player, year))?.name,
                          hasText(player.Age) && `${player.Age} yrs`,
                          hasText(player.Height) && player.Height,
                        ].filter(Boolean).join(", ")}
                      </span>
                    </th>
                    {columns.map((stat) => <td key={stat}>{show(stat, stats[stat])}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </main>
  );
};

export default Stats;
