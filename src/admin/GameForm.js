import React, { useState } from "react";
import { MONTHS, PHASES, STAT_FIELDS, gameDate, hasNoTeams, parseScores, sideTeams } from "../league/league";

const emptyGame = (year) => ({
  year: String(year),
  sport: "",
  date: "",
  video: "",
  phase: PHASES[0],
  points: 1,
  team1: { ids: [], scores: [] },
  team2: { ids: [], scores: [] },
});

/** One side of a game: a team, and optionally a second team playing with it. */
const SideFields = ({ name, side, teams, onChange }) => {
  const ids = sideTeams(side);
  // Kept as typed, so commas can be added and deleted freely.
  const [scores, setScores] = useState((side.scores ?? []).join(", "));
  const pick = (index, id) => {
    const next = [...ids];
    next[index] = id;
    onChange({ ids: next.filter(Boolean), scores: side.scores ?? [] });
  };
  return (
    <>
      {[0, 1].map((index) => (
        <React.Fragment key={index}>
          <label htmlFor={`${name}-${index}`}>{index ? `${name} partner (optional):` : `${name}:`}</label>
          <select id={`${name}-${index}`} value={ids[index] ?? ""} onChange={(e) => pick(index, e.target.value)}>
            <option value="">{index ? "No partner" : "Select a team"}</option>
            {teams.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
          </select>
        </React.Fragment>
      ))}
      <label htmlFor={`${name}-scores`}>{name} score (for volleyball, each set: 25, 20, 15):</label>
      <input
        id={`${name}-scores`}
        type="text"
        value={scores}
        onChange={(e) => {
          setScores(e.target.value);
          onChange({ ids, scores: parseScores(e.target.value) });
        }}
      />
    </>
  );
};

const readWinner = (value) => {
  if (value === "") return null;
  return value === "tie" ? "tie" : Number(value);
};

const problemWith = ({ sport, date, year, points, team1, team2 }) => {
  const teams = [...sideTeams(team1), ...sideTeams(team2)];
  const mixed = points === 0 && hasNoTeams({ team1, team2 });
  if (!sport) return "Choose a sport.";
  if (!mixed && (!sideTeams(team1).length || !sideTeams(team2).length)) {
    return "Choose a team for each side. Only games worth 0 points can have no teams.";
  }
  if (new Set(teams).size !== teams.length) return "The same team is listed twice.";
  const day = gameDate({ date, year });
  if (Number.isNaN(day.getTime())) return "Enter the date like 05/02 | 7:00 PM.";
  if (!MONTHS.includes(day.toLocaleString("en-US", { month: "long" }))) return "Games run from May to August.";
  if ((team1.scores ?? []).length !== (team2.scores ?? []).length) return "Both sides need the same number of scores.";
  if ([...(team1.scores ?? []), ...(team2.scores ?? [])].some((score) => !/^\d+$/.test(score))) return "Scores can only be numbers.";
  return null;
};

const GameForm = ({ game, teams, seasons, season, onSave, onCancel }) => {
  const [draft, setDraft] = useState(game ?? emptyGame(season.year));
  const set = (changes) => setDraft((previous) => ({ ...previous, ...changes }));
  const teamIds = seasons.find(({ year }) => year === Number(draft.year))?.teamIds ?? [];
  const seasonTeams = teams.filter(({ id }) => teamIds.includes(id));

  const handleSubmit = (event) => {
    event.preventDefault();
    const problem = problemWith(draft);
    if (problem) return alert(problem);
    return onSave({ ...draft, month: gameDate(draft).toLocaleString("en-US", { month: "long" }) });
  };

  return (
    <form className="add-schedule" onSubmit={handleSubmit}>
      <h2 className="schedule-update-title">{game ? "Edit Game" : "Add Game"}</h2>

      <label htmlFor="game-season">Season:</label>
      <select id="game-season" value={draft.year} onChange={(e) => set({ year: e.target.value })}>
        {seasons.map(({ year }) => <option key={year} value={year}>{year}</option>)}
      </select>

      <label htmlFor="game-sport">Sport:</label>
      <select id="game-sport" value={draft.sport} onChange={(e) => set({ sport: e.target.value })}>
        <option value="">Select a sport</option>
        {Object.keys(STAT_FIELDS).map((sport) => <option key={sport} value={sport}>{sport}</option>)}
      </select>

      <label htmlFor="game-shown-as">Shown as, if it was something different (optional):</label>
      <input id="game-shown-as" type="text" placeholder="Kickball" value={draft.shownAs ?? ""} onChange={(e) => set({ shownAs: e.target.value })} />

      <label htmlFor="game-date">Date and time:</label>
      <input id="game-date" type="text" placeholder="05/02 | 7:00 PM" value={draft.date} onChange={(e) => set({ date: e.target.value })} />

      <label htmlFor="game-phase">Part of the season:</label>
      <select id="game-phase" value={draft.phase ?? PHASES[0]} onChange={(e) => set({ phase: e.target.value })}>
        {PHASES.map((phase) => <option key={phase} value={phase}>{phase}</option>)}
      </select>

      <label htmlFor="game-points">Points for a win:</label>
      <select id="game-points" value={draft.points ?? 1} onChange={(e) => set({ points: Number(e.target.value) })}>
        <option value={1}>1</option>
        <option value={2}>2 (bonus game)</option>
        <option value={0}>0 (doesn't count)</option>
      </select>

      <SideFields name="Side 1" side={draft.team1} teams={seasonTeams} onChange={(team1) => set({ team1 })} />
      <SideFields name="Side 2" side={draft.team2} teams={seasonTeams} onChange={(team2) => set({ team2 })} />

      <label htmlFor="game-winner">Winner, if you don't have the scores:</label>
      <select
        id="game-winner"
        value={draft.winner ?? ""}
        onChange={(e) => set({ winner: readWinner(e.target.value) })}
      >
        <option value="">Use the scores</option>
        <option value={0}>Side 1</option>
        <option value={1}>Side 2</option>
        <option value="tie">Tie</option>
      </select>

      <label htmlFor="game-video">YouTube link:</label>
      <input id="game-video" type="url" placeholder="https://youtu.be/..." value={draft.video ?? ""} onChange={(e) => set({ video: e.target.value })} />

      <button type="submit">{game ? "Update Game" : "Add Game"}</button>
      {game && <button type="button" onClick={onCancel}>Cancel</button>}
    </form>
  );
};

export default GameForm;
