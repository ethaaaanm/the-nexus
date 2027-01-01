import React, { useState } from "react";
import { addDoc, collection, deleteField, doc, updateDoc, writeBatch } from "firebase/firestore";
import { db } from "../firebaseConfig";
import { gameDate, gameDay, gamePoints, gameSides, gamesInSeason, hasNoTeams, hasPlayed, seasonAverages, sideTeams, sportName, winner } from "../league/league";
import { sportIcons } from "../league/sportIcons";
import EditRow, { useOpenRow } from "./EditRow";
import GameForm from "./GameForm";
import StatsGrid from "./StatsGrid";

const NEW = "new";

const GameSummary = ({ game, teams }) => {
  const names = (side) => sideTeams(side).map((id) => teams.find((team) => team.id === id)?.name ?? "Unknown team").join(" + ");
  const result = winner(game);
  const [main, other] = result === 1 ? [...gameSides(game)].reverse() : gameSides(game);
  const verb = result === null ? "vs" : result === "tie" ? "tied" : "beat";
  const scores = (main?.scores ?? []).map((score, index) => `${score}-${other?.scores?.[index] ?? "?"}`);
  return (
    <>
      <img src={sportIcons[game.sport]} alt="" />
      <span className="row-when">{gameDay(game)}</span>
      <span className="row-main">
        <strong>{hasNoTeams(game) ? "Mixed teams" : `${names(main)} ${verb} ${names(other)}`}</strong>
        <span>{sportName(game)}</span>
      </span>
      <span className="row-side">
        {scores.map((pair, index) => <React.Fragment key={index}>{index > 0 && ", "}<span className="pair">{pair}</span></React.Fragment>)}
        {!scores.length && (result === null && gamePoints(game) > 0 ? "No result" : "No score")}
      </span>
    </>
  );
};

/** The details and the player stats of one game, one at a time. */
const GameEditor = ({ game, canLeave, onDelete, ...shared }) => {
  const [part, setPart] = useState("details");
  const change = (next) => { if (next !== part && canLeave()) setPart(next); };
  return (
    <>
      <div className="parts" role="group" aria-label="Edit">
        <button type="button" aria-pressed={part === "details"} onClick={() => change("details")}>Result and details</button>
        <button type="button" aria-pressed={part === "stats"} onClick={() => change("stats")}>Player stats</button>
      </div>
      {part === "details" ? <GameForm game={game} onDelete={onDelete} {...shared} /> : <StatsGrid game={game} {...shared} />}
    </>
  );
};

const GamesTab = ({ schedule, players, teams, seasons, season, save, setUnsaved, canLeave }) => {
  const { openId, toggle, close } = useOpenRow(canLeave);
  const [sport, setSport] = useState("");
  const all = gamesInSeason(schedule, season.year);
  const games = all.filter((game) => !sport || game.sport === sport);
  const now = new Date();
  // A practice game that's over doesn't need a result.
  const groupOf = (game) => {
    if (winner(game) !== null) return "Finished";
    if (!(gameDate(game) <= now)) return "Coming up";
    return gamePoints(game) > 0 ? "Needs a result" : "Finished";
  };
  const groups = ["Needs a result", "Coming up", "Finished"]
    .map((title) => [title, games.filter((game) => groupOf(game) === title)])
    .map(([title, list]) => [title, title === "Finished" ? list.reverse() : list])
    .filter(([, list]) => list.length);

  const saveGame = async ({ id, ...fields }) => {
    const saved = await save(
      () => (id ? updateDoc(doc(db, "schedule", id), fields) : addDoc(collection(db, "schedule"), fields)),
      ["schedule"], id ? "Game saved." : "Game added.",
    );
    if (saved) close();
  };

  const deleteGame = async (game) => {
    const withStats = players.filter((player) => player.Stats?.[game.id]);
    const played = withStats.filter((player) => hasPlayed(player.Stats[game.id])).length;
    const extra = played ? ` This also deletes the stats of ${played} ${played === 1 ? "player" : "players"} for it.` : "";
    if (!window.confirm(`Delete the ${gameDay(game)} ${sportName(game)} game?${extra} This can't be undone.`)) return;
    const remaining = schedule.filter(({ id }) => id !== game.id);
    const deleted = await save(async () => {
      const batch = writeBatch(db);
      batch.delete(doc(db, "schedule", game.id));
      withStats.forEach(({ id, Stats }) => batch.update(doc(db, "players", id), {
        [`Stats.${game.id}`]: deleteField(), seasonAverages: seasonAverages(Stats, remaining),
      }));
      await batch.commit();
    }, ["schedule", "players"], "Game deleted.");
    if (deleted) close();
  };

  const shared = { teams, seasons, season, players, schedule, save, setUnsaved };
  return (
    <section>
      <div className="list-tools">
        <label className="field inline">Show
          <select value={sport} onChange={(event) => { if (canLeave()) { close(); setSport(event.target.value); } }}>
            <option value="">All sports</option>
            {Object.keys(sportIcons).map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>
        <button type="button" className="main-button" onClick={() => toggle(NEW)}>{openId === NEW ? "Cancel" : "Add game"}</button>
      </div>
      {openId === NEW && (
        <div className="new-item"><h2>New game</h2><GameForm {...shared} onSave={saveGame} /></div>
      )}
      {groups.map(([title, list]) => (
        <div key={title} className="group">
          <h2>{title} <span>{list.length}</span></h2>
          {list.map((game) => (
            <EditRow key={game.id} open={openId === game.id} onToggle={() => toggle(game.id)} summary={<GameSummary game={game} teams={teams} />}>
              <GameEditor {...shared} game={game} canLeave={canLeave} onSave={saveGame} onDelete={() => deleteGame(game)} />
            </EditRow>
          ))}
        </div>
      ))}
      {!groups.length && <p className="empty">{sport ? `No ${sport} games in ${season.year}.` : `No games in ${season.year} yet.`}</p>}
    </section>
  );
};

export default GamesTab;
