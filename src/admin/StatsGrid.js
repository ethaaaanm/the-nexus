import React, { useState } from "react";
import { doc, writeBatch } from "firebase/firestore";
import { db } from "../firebaseConfig";
import { STAT_FIELDS, gameSides, hasPlayed, parseStat, playerTeam, seasonAverages, shortStat, sideTeams } from "../league/league";
import TeamLogo from "../league/TeamLogo";

const byName = (a, b) => a.playerName.localeCompare(b.playerName);

/** Everyone's stats for one game, like a box score. Blank means they didn't play. */
const StatsGrid = ({ game, players, teams, schedule, save, setUnsaved }) => {
  const [typed, setTyped] = useState({});
  const [added, setAdded] = useState([]);
  const [busy, setBusy] = useState(false);
  const columns = STAT_FIELDS[game.sport] ?? [];
  const playing = gameSides(game).flatMap(sideTeams);
  const teamOf = (player) => playerTeam(player, game.year);
  // A mixed game has no teams, so list everyone in that season.
  const listed = players.filter((player) =>
    (playing.length ? playing.includes(teamOf(player)) : teamOf(player)) || hasPlayed(player.Stats?.[game.id]) || added.includes(player.id));
  const groups = [...new Set([...playing, ...listed.map(teamOf)])]
    .map((id) => [id, listed.filter((player) => teamOf(player) === id).sort(byName)])
    .filter(([, list]) => list.length);
  const others = players.filter((player) => !listed.includes(player)).sort(byName);

  const type = (id, stat, value) => {
    setUnsaved(true);
    setTyped((previous) => ({ ...previous, [id]: { ...previous[id], [stat]: value.replace(/\D/g, "") } }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setBusy(true);
    const saved = await save(async () => {
      const batch = writeBatch(db);
      Object.entries(typed).forEach(([id, values]) => {
        const player = players.find((item) => item.id === id);
        const stats = { ...player.Stats?.[game.id], sport: game.sport };
        Object.entries(values).forEach(([stat, value]) => { stats[stat] = parseStat(value); });
        batch.update(doc(db, "players", id), {
          [`Stats.${game.id}`]: stats,
          seasonAverages: seasonAverages({ ...player.Stats, [game.id]: stats }, schedule),
        });
      });
      await batch.commit();
    }, ["players"], "Stats saved.");
    setBusy(false);
    if (saved) setTyped({});
  };

  return (
    <form className="admin-form" onSubmit={handleSubmit}>
      <p className="hint">Leave a player blank if they didn't play. Use 0 if they played but didn't score.</p>
      <div className="table-scroll">
        <table className="stats-grid">
          <thead>
            <tr><th scope="col">Player</th>{columns.map((stat) => <th key={stat} scope="col"><abbr title={stat.replace(/ \(.*/, "")}>{shortStat(stat)}</abbr></th>)}</tr>
          </thead>
          {groups.map(([teamId, list]) => (
            <tbody key={teamId ?? "none"}>
              <tr className="grid-team"><th colSpan={columns.length + 1} scope="rowgroup"><TeamLogo id={teamId} size={20} />{teams.find((team) => team.id === teamId)?.name ?? "No team"}</th></tr>
              {list.map((player) => (
                <tr key={player.id}>
                  <th scope="row">{player.playerName}</th>
                  {columns.map((stat) => (
                    <td key={stat}>
                      <input
                        type="text" inputMode="numeric" maxLength={3} aria-label={`${player.playerName}, ${stat.replace(/ \(.*/, "")}`}
                        value={typed[player.id]?.[stat] ?? player.Stats?.[game.id]?.[stat] ?? ""}
                        onFocus={(event) => event.target.select()}
                        onChange={(event) => type(player.id, stat, event.target.value)}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
      {others.length > 0 && (
        <label className="field short">Add someone who filled in
          <select value="" onChange={(event) => setAdded([...added, event.target.value])}>
            <option value="">Choose a player</option>
            {others.map((player) => <option key={player.id} value={player.id}>{player.playerName}</option>)}
          </select>
        </label>
      )}
      <div className="form-end">
        <button type="submit" className="main-button" disabled={busy || !Object.keys(typed).length}>{busy ? "Saving" : "Save stats"}</button>
      </div>
    </form>
  );
};

export default StatsGrid;
