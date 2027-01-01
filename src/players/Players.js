import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import CaptainMark from "../league/CaptainMark";
import SeasonPicker from "../league/SeasonPicker";
import TeamLogo, { teamColor } from "../league/TeamLogo";
import { formatPlace, gamesInSeason, placedStandings, playerTeam } from "../league/league";
import { load } from "../league/load";
import { useSeasons } from "../league/useSeasons";

const Arrow = () => (
  <svg className="arrow" width="10" height="16" viewBox="0 0 10 16" aria-hidden="true"><path d="M1 1L8 8L1 15" /></svg>
);

const TeamRosters = ({ players, teams, games, season }) => (
  <div className="rosters">
    {placedStandings(gamesInSeason(games, season.year), season).map(({ id, place, shortRecord }) => {
      const roster = players.filter((player) => playerTeam(player, season.year) === id);
      return (
        <section key={id}>
          <div className="roster-top" style={{ borderColor: teamColor(id) }}>
            <TeamLogo id={id} size={60} />
            <h2 className="heading">{teams.find((team) => team.id === id)?.name ?? "Unknown team"}</h2>
            {place && <p className="finish"><b>{formatPlace(place)}</b>{shortRecord}</p>}
          </div>
          {roster.length === 0 && <p className="empty">No players yet.</p>}
          {roster.map((player) => (
            <Link key={player.id} className="roster-player" to={`/players/${player.id}`}><span>{player.playerName}<CaptainMark player={player} year={season.year} /></span><Arrow /></Link>
          ))}
        </section>
      );
    })}
  </div>
);

const Everyone = ({ players, teams, seasons }) => (
  <div className="table-scroll">
    <table className="everyone">
      <thead>
        <tr><th scope="col">Player</th>{seasons.map(({ year }) => <th key={year} scope="col">{year}</th>)}</tr>
      </thead>
      <tbody>
        {players.map((player) => (
          <tr key={player.id}>
            <th scope="row"><Link to={`/players/${player.id}`}>{player.playerName}</Link></th>
            {seasons.map(({ year }) => {
              const team = teams.find(({ id }) => id === playerTeam(player, year));
              return (
                <td key={year}>
                  {team ? <span className="team"><TeamLogo id={team.id} size={22} />{team.name}</span>
                    : <span className="away" role="img" aria-label="Didn't play">–</span>}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const Players = () => {
  const { seasons, season: current } = useSeasons();
  const [players, setPlayers] = useState(null);
  const [teams, setTeams] = useState(null);
  const [games, setGames] = useState(null);
  // Kept in the address, so going back from a profile returns to the same list.
  const [params, setParams] = useSearchParams();

  useEffect(() => {
    load("players").then((list) => setPlayers(list.sort((a, b) => a.playerName.localeCompare(b.playerName))));
    load("teams").then(setTeams);
    load("schedule").then(setGames);
  }, []);

  const everyone = params.get("view") === "everyone";
  const season = seasons.find(({ year }) => String(year) === params.get("season")) ?? current;
  const show = (next) => setParams(next, { replace: true });

  return (
    <main className="wrap page players-page">
      <h1>Players</h1>
      <div className="players-tools">
        <div className="sport-tabs" role="group" aria-label="View">
          <button className="sport-tab" aria-pressed={!everyone} onClick={() => show({})}>By team</button>
          <button className="sport-tab" aria-pressed={everyone} onClick={() => show({ view: "everyone" })}>Everyone</button>
        </div>
        {!everyone && season && <SeasonPicker seasons={seasons} season={season} onPick={(year) => show({ season: year })} />}
      </div>
      {!(season && players && teams && games) ? <p className="empty">Loading players…</p>
        : everyone ? <Everyone players={players} teams={teams} seasons={seasons} />
          : <TeamRosters players={players} teams={teams} games={games} season={season} />}
    </main>
  );
};

export default Players;
