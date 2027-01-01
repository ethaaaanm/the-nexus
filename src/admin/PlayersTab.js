import React, { useState } from "react";
import { deleteDoc, doc, setDoc, updateDoc } from "firebase/firestore";
import { db } from "../firebaseConfig";
import { playerTeam, playerTeams } from "../league/league";
import CaptainMark from "../league/CaptainMark";
import TeamLogo from "../league/TeamLogo";
import EditRow, { useOpenRow } from "./EditRow";

const NEW = "new";

const PlayerForm = ({ player, seasons, season, teams, defaultTeam, onSave, onDelete, setUnsaved }) => {
  const [draft, setDraft] = useState({
    playerName: player?.playerName ?? "", Age: player?.Age ?? "", Height: player?.Height ?? "",
    teams: player ? playerTeams(player) : { [season.year]: defaultTeam },
    captain: player?.captain ?? {},
  });
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (changes) => { setUnsaved(true); setDraft((previous) => ({ ...previous, ...changes })); };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!draft.playerName.trim()) return setProblem("Add the player's name.");
    setProblem("");
    setBusy(true);
    await onSave({ ...draft, playerName: draft.playerName.trim() });
    return setBusy(false);
  };

  return (
    <form className="admin-form" onSubmit={handleSubmit} noValidate>
      <div className="form-line">
        <label className="field grow">Name<input type="text" value={draft.playerName} onChange={(event) => set({ playerName: event.target.value })} /></label>
        <label className="field">Age<input type="text" inputMode="numeric" value={draft.Age} onChange={(event) => set({ Age: event.target.value })} /></label>
        <label className="field">Height<input type="text" placeholder={"5'9"} value={draft.Height} onChange={(event) => set({ Height: event.target.value })} /></label>
      </div>
      <div className="form-line">
        {seasons.map(({ year, teamIds }) => (
          <div key={year} className="season-team-choice">
            <label className="field">{year} team
              <select value={draft.teams[year] ?? ""} onChange={(event) => set({ teams: { ...draft.teams, [year]: event.target.value } })}>
                <option value="">Didn't play</option>
                {teams.filter(({ id }) => teamIds?.includes(id)).map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </select>
            </label>
            {draft.teams[year] && (
              <label className="check">
                <input type="checkbox" checked={Boolean(draft.captain[year])} onChange={(event) => set({ captain: { ...draft.captain, [year]: event.target.checked } })} />
                {year} captain
              </label>
            )}
          </div>
        ))}
      </div>
      {problem && <p className="problem" role="alert">{problem}</p>}
      <div className="form-end">
        <button type="submit" className="main-button" disabled={busy}>{busy ? "Saving" : player ? "Save player" : "Add player"}</button>
        {player && <button type="button" className="delete-button" onClick={onDelete}>Delete player</button>}
      </div>
    </form>
  );
};

const PlayersTab = ({ players, teams, seasons, season, save, setUnsaved, canLeave }) => {
  const { openId, toggle, close } = useOpenRow(canLeave);
  const [search, setSearch] = useState("");
  const [teamId, setTeamId] = useState("");
  const teamOf = (player) => teams.find(({ id }) => id === playerTeam(player, season.year));
  const shown = players
    .filter((player) => player.playerName.toLowerCase().includes(search.trim().toLowerCase()))
    .filter((player) => !teamId || (teamOf(player)?.id ?? "none") === teamId)
    .sort((a, b) => a.playerName.localeCompare(b.playerName));

  const savePlayer = async (player, fields) => {
    const id = player?.id ?? `player_${Date.now()}`;
    const saved = await save(
      () => (player ? updateDoc(doc(db, "players", id), fields) : setDoc(doc(db, "players", id), { playerID: id, ...fields })),
      ["players"], player ? "Player saved." : "Player added.",
    );
    if (saved) close();
  };
  const deletePlayer = async (player) => {
    if (!window.confirm(`Delete ${player.playerName} and all their stats? This can't be undone.`)) return;
    if (await save(() => deleteDoc(doc(db, "players", player.id)), ["players"], "Player deleted.")) close();
  };

  const form = { seasons, season, teams, setUnsaved };
  return (
    <section>
      <div className="list-tools">
        <label className="field inline">Search<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        <label className="field inline">Team
          <select value={teamId} onChange={(event) => setTeamId(event.target.value)}>
            <option value="">Everyone</option>
            {teams.filter(({ id }) => season.teamIds?.includes(id)).map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            <option value="none">Not in {season.year}</option>
          </select>
        </label>
        <button type="button" className="main-button" onClick={() => toggle(NEW)}>{openId === NEW ? "Cancel" : "Add player"}</button>
      </div>
      {openId === NEW && (
        <div className="new-item"><h2>New player</h2><PlayerForm {...form} defaultTeam={teamId === "none" ? "" : teamId} onSave={(fields) => savePlayer(null, fields)} /></div>
      )}
      <div className="group">
        <h2>Players <span>{shown.length}</span></h2>
        {shown.map((player) => {
          const team = teamOf(player);
          return (
            <EditRow
              key={player.id} open={openId === player.id} onToggle={() => toggle(player.id)}
              summary={<><span className="row-main"><strong>{player.playerName}<CaptainMark player={player} year={season.year} /></strong></span><span className="row-side row-team">{team ? <><TeamLogo id={team.id} size={22} />{team.name}</> : `Not in ${season.year}`}</span></>}
            >
              <PlayerForm {...form} player={player} onSave={(fields) => savePlayer(player, fields)} onDelete={() => deletePlayer(player)} />
            </EditRow>
          );
        })}
        {!shown.length && <p className="empty">No players match.</p>}
      </div>
    </section>
  );
};

export default PlayersTab;
