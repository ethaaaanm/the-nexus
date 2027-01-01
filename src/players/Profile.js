import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import CaptainMark from "../league/CaptainMark";
import SeasonPicker from "../league/SeasonPicker";
import TeamLogo, { teamColor } from "../league/TeamLogo";
import { SPORTS, STAT_FIELDS, formatPlace, gameDay, gamesInSeason, hasPlayed, placedStandings, playerTeam, seasonAverages, seasonFinished, shortStat } from "../league/league";
import { load } from "../league/load";
import { sportIcons } from "../league/sportIcons";
import { useSeasons } from "../league/useSeasons";

const hasText = (value) => value && value !== "-";
const fullStat = (stat) => stat.replace(/ \(.*/, "");

const SeasonRow = ({ player, year, team, games, season }) => {
  const seasonGames = gamesInSeason(games, year);
  const { place, shortRecord } = placedStandings(seasonGames, season).find(({ id }) => id === team.id) ?? {};
  const champions = place === 1 && seasonFinished(seasonGames);
  return (
    <Link className="season-row" to={`/players?season=${year}`}>
      <span className="season-year">{year}</span>
      <TeamLogo id={team.id} size={44} />
      <span className="season-team">{team.name}<CaptainMark player={player} year={year} /></span>
      {place && <span className="finish"><b className={champions ? "champions" : undefined}>{champions ? "Champions" : formatPlace(place)}</b>{shortRecord}</span>}
    </Link>
  );
};

/** Averages for one sport at a time, with the games they came from. */
const PlayerStats = ({ player, games }) => {
  const averages = seasonAverages(player.Stats, games);
  const years = Object.keys(averages).map(Number).sort((a, b) => b - a);
  const [pickedYear, setYear] = useState(years[0]);
  const [pickedSport, setSport] = useState(SPORTS[0]);
  if (!years.length) return null;

  const sports = SPORTS.filter((name) => averages[pickedYear][name]);
  const sport = sports.includes(pickedSport) ? pickedSport : sports[0];
  const stats = STAT_FIELDS[sport];
  const played = gamesInSeason(games, pickedYear)
    .map((game) => ({ game, line: player.Stats[game.id] }))
    .filter(({ game, line }) => {
      const { sport: saved, ...values } = line ?? {};
      return (saved ?? game.sport) === sport && hasPlayed(values);
    });

  return (
    <section className="profile-stats">
      <div className="section-top">
        <h2 className="heading">{pickedYear} averages</h2>
        <SeasonPicker seasons={years.map((year) => ({ year }))} season={{ year: pickedYear }} onPick={setYear} />
      </div>
      <div className="sport-tabs" role="group" aria-label="Sport">
        {sports.map((name) => (
          <button key={name} className="sport-tab" aria-pressed={name === sport} onClick={() => setSport(name)}>
            <img src={sportIcons[name]} alt="" />{name}
          </button>
        ))}
      </div>
      <dl className="averages">
        {stats.map((stat) => (
          <div key={stat}><dt>{fullStat(stat)}</dt><dd>{Number(averages[pickedYear][sport][stat] ?? 0).toFixed(1)}</dd></div>
        ))}
      </dl>
      <div className="table-scroll">
        <table className="player-games">
          <thead>
            <tr>
              <th scope="col">Game</th>
              {stats.map((stat) => <th key={stat} scope="col"><abbr title={fullStat(stat)}>{shortStat(stat)}</abbr></th>)}
              <th scope="col">Video</th>
            </tr>
          </thead>
          <tbody>
            {played.map(({ game, line }) => (
              <tr key={game.id}>
                <th scope="row">{gameDay(game)}</th>
                {stats.map((stat) => <td key={stat}>{line[stat] ?? "–"}</td>)}
                <td>
                  {game.video && (
                    <a className="play" href={game.video} aria-label={`Watch ${sport}, ${gameDay(game)}`}>
                      <svg width="14" height="16" viewBox="0 0 12 14" aria-hidden="true"><path d="M0 0L12 7L0 14Z" /></svg>
                    </a>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};

const Profile = () => {
  const { playerId } = useParams();
  const { seasons } = useSeasons();
  const [players, setPlayers] = useState(null);
  const [teams, setTeams] = useState(null);
  const [games, setGames] = useState(null);

  useEffect(() => {
    load("players").then(setPlayers);
    load("teams").then(setTeams);
    load("schedule").then(setGames);
  }, []);

  if (!(seasons.length && players && teams && games)) return <main className="wrap page"><p className="empty">Loading player…</p></main>;

  const player = players.find(({ id }) => id === playerId);
  if (!player) {
    return (
      <main className="wrap page">
        <div>
          <h1>Player not found</h1>
          <div className="actions"><Link className="action main" to="/players">See all players</Link></div>
        </div>
      </main>
    );
  }

  const history = seasons
    .map((season) => ({ season, year: season.year, team: teams.find(({ id }) => id === playerTeam(player, season.year)) }))
    .filter(({ team }) => team);
  const latest = history[0]?.team;
  const [firstName, ...otherNames] = player.playerName.trim().split(/\s+/);

  return (
    <main>
      <header className="profile-top" style={{ borderColor: latest && teamColor(latest.id) }}>
        {latest && <div className="profile-logo"><TeamLogo id={latest.id} size={440} /></div>}
        <div className="wrap">
          <Link className="back" to="/players">
            <svg className="arrow" width="10" height="16" viewBox="0 0 10 16" aria-hidden="true"><path d="M9 1L2 8L9 15" /></svg>All players
          </Link>
          <h1><span>{firstName}</span> <span>{otherNames.join(" ")}</span></h1>
          <p className="profile-facts">
            {latest && <b><TeamLogo id={latest.id} size={32} />{latest.name}</b>}
            {hasText(player.Age) && <span>{player.Age} yrs</span>}
            {hasText(player.Height) && <span>{player.Height}</span>}
          </p>
        </div>
      </header>
      <div className="wrap page">
        {history.length > 0 && (
          <section>
            <div className="section-top"><h2 className="heading">Teams</h2></div>
            {history.map((entry) => <SeasonRow key={entry.year} {...entry} player={player} games={games} />)}
          </section>
        )}
        <PlayerStats key={player.id} player={player} games={games} />
      </div>
    </main>
  );
};

export default Profile;
