import React, { useState } from "react";
import { MONTHS, PHASES, STAT_FIELDS, gameDate, hasNoTeams, phaseName, sideTeams, winner } from "../league/league";
import TeamLogo from "../league/TeamLogo";

const VOLLEYBALL_SETS = 5;
const POINTS_FOR = { Bonus: 2, "Pre-season": 0, "Pre-shuffle": 0 };
const emptyGame = { sport: "", phase: PHASES[0], points: 1, video: "", team1: { ids: [], scores: [] }, team2: { ids: [], scores: [] } };

const two = (number) => String(number).padStart(2, "0");

/** "06/13 | 7:00 PM" in 2026 -> { day: "2026-06-13", time: "19:00" }, for the date and time boxes. */
export const splitDate = (game) => {
  const date = gameDate(game);
  if (Number.isNaN(date.getTime())) return { day: "", time: "" };
  return {
    day: `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`,
    time: /[ap]m/i.test(game.date) ? `${two(date.getHours())}:${two(date.getMinutes())}` : "",
  };
};

/** The reverse, as games are stored. */
export const joinDate = (day, time) => {
  const [, month, date] = day.split("-");
  const [hours, minutes] = time.split(":");
  const clock = time ? ` | ${Number(hours) % 12 || 12}:${minutes} ${Number(hours) < 12 ? "AM" : "PM"}` : "";
  return `${month}/${date}${clock}`;
};

const trimEnd = (scores) => scores.slice(0, scores.reduce((last, score, index) => (score.trim() ? index + 1 : last), 0));

const problemWith = (game, hasSeason) => {
  const { sport, year, points, team1, team2 } = game;
  const day = gameDate(game);
  if (!sport) return "Choose a sport.";
  if (Number.isNaN(day.getTime())) return "Choose a date.";
  if (!MONTHS.includes(game.month)) return "Games run from May to August.";
  if (!hasSeason) return `There isn't a ${year} season yet. Add it in Seasons first.`;
  const mixed = points === 0 && hasNoTeams(game);
  if (!mixed && (!sideTeams(team1).length || !sideTeams(team2).length)) {
    return "Choose a team for each side. Only games worth 0 points can have no teams.";
  }
  if (team1.scores.length !== team2.scores.length || [...team1.scores, ...team2.scores].some((score) => !score.trim())) {
    return "Both sides need a score.";
  }
  if ([...team1.scores, ...team2.scores].some((score) => !/^\d+$/.test(score.trim()))) return "Scores can only be numbers.";
  return null;
};

const Side = ({ name, side, taken, teams, boxes, onTeams, onScore }) => (
  <fieldset className="side">
    <legend>{name}</legend>
    <div className="team-choices">
      {teams.map((team) => (
        <button key={team.id} type="button" aria-pressed={sideTeams(side).includes(team.id)} className={taken.includes(team.id) ? "taken" : ""} onClick={() => onTeams(team.id)}>
          <TeamLogo id={team.id} size={22} />{team.name}
        </button>
      ))}
    </div>
    <div className="score-boxes">
      <span>{boxes > 1 ? "Sets" : "Score"}</span>
      {Array.from({ length: boxes }, (_, index) => (
        <input
          key={index} type="text" inputMode="numeric" maxLength={3}
          aria-label={boxes > 1 ? `${name}, set ${index + 1}` : `${name} score`}
          value={side.scores?.[index] ?? ""} onChange={(event) => onScore(index, event.target.value)}
        />
      ))}
    </div>
  </fieldset>
);

/** Adds a game, or edits one. The season comes from the date. */
const GameForm = ({ game, teams, seasons, season, onSave, onDelete, setUnsaved }) => {
  const [draft, setDraft] = useState(game ?? emptyGame);
  const [when, setWhen] = useState(game ? splitDate(game) : { day: "", time: "19:00" });
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (changes) => { setUnsaved(true); setDraft((previous) => ({ ...previous, ...changes })); };
  const setDate = (changes) => { setUnsaved(true); setWhen((previous) => ({ ...previous, ...changes })); };

  const year = when.day ? Number(when.day.slice(0, 4)) : season.year;
  const inSeason = seasons.find((item) => item.year === year);
  const seasonTeams = teams.filter(({ id }) => (inSeason ?? season).teamIds?.includes(id));
  const sides = [draft.team1, draft.team2];
  const boxes = Math.max(draft.sport === "Volleyball" ? VOLLEYBALL_SETS : 1, ...sides.map((side) => side?.scores?.length ?? 0));
  const hasScores = sides.some((side) => side?.scores?.some((score) => String(score).trim()));

  const toggleTeam = (index, id) => {
    const chosen = sideTeams(sides[index]);
    const mine = chosen.includes(id) ? chosen.filter((other) => other !== id) : [...chosen, id];
    let theirs = sideTeams(sides[1 - index]).filter((other) => other !== id);
    // Once half the teams are on one side, the rest must be on the other.
    if (!theirs.length && mine.length * 2 === seasonTeams.length) theirs = seasonTeams.map((team) => team.id).filter((other) => !mine.includes(other));
    const next = [];
    next[index] = { ids: mine, scores: sides[index]?.scores ?? [] };
    next[1 - index] = { ids: theirs, scores: sides[1 - index]?.scores ?? [] };
    set({ team1: next[0], team2: next[1] });
  };
  const setScore = (index, box, value) => {
    const scores = Array.from({ length: Math.max(box + 1, sides[index]?.scores?.length ?? 0) }, (_, i) => String(sides[index]?.scores?.[i] ?? ""));
    scores[box] = value;
    set({ [index ? "team2" : "team1"]: { ...sides[index], scores } });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const tidy = (side) => ({ ...side, scores: trimEnd((side?.scores ?? []).map(String)).map((score) => score.trim()) });
    const ready = { ...draft, year: String(year), date: when.day ? joinDate(when.day, when.time) : "", team1: tidy(draft.team1), team2: tidy(draft.team2) };
    ready.month = when.day ? gameDate(ready).toLocaleString("en-US", { month: "long" }) : "";
    // Scores decide the winner, so a typed one would only go out of date.
    if (ready.team1.scores.length) ready.winner = null;
    const found = problemWith(ready, inSeason);
    setProblem(found ?? "");
    if (found) return;
    setBusy(true);
    await onSave(ready);
    setBusy(false);
  };

  const sideName = (index) => sideTeams(sides[index]).map((id) => teams.find((team) => team.id === id)?.name).join(" + ") || `Side ${index + 1}`;
  const result = hasScores ? winner({ ...draft, winner: null }) : null;

  return (
    <form className="admin-form" onSubmit={handleSubmit} noValidate>
      <div className="form-line">
        <label className="field">Sport
          <select value={draft.sport} onChange={(event) => set({ sport: event.target.value })}>
            <option value="">Choose a sport</option>
            {Object.keys(STAT_FIELDS).map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>
        <label className="field">Date<input type="date" value={when.day} onChange={(event) => setDate({ day: event.target.value })} /></label>
        <label className="field">Time<input type="time" value={when.time} onChange={(event) => setDate({ time: event.target.value })} /></label>
      </div>
      <div className="sides">
        {[0, 1].map((index) => (
          <Side
            key={index} name={`Side ${index + 1}`} side={sides[index] ?? {}} taken={sideTeams(sides[1 - index])} teams={seasonTeams} boxes={boxes}
            onTeams={(id) => toggleTeam(index, id)} onScore={(box, value) => setScore(index, box, value)}
          />
        ))}
      </div>
      {hasScores ? (
        <p className="result">{result === null ? "Fill in both scores to see who won." : result === "tie" ? "It's a tie." : `Winner: ${sideName(result)}`}</p>
      ) : (
        <label className="field short">Winner, if you don't have the score
          <select
            value={draft.winner ?? ""}
            onChange={({ target: { value } }) => set({ winner: value === "" ? null : value === "tie" ? "tie" : Number(value) })}
          >
            <option value="">Not played yet</option>
            <option value={0}>{sideName(0)}</option>
            <option value={1}>{sideName(1)}</option>
            <option value="tie">Tie</option>
          </select>
        </label>
      )}
      <div className="form-line">
        <label className="field">Part of the season
          <select value={draft.phase ?? PHASES[0]} onChange={({ target: { value } }) => set({ phase: value, points: POINTS_FOR[value] ?? 1 })}>
            {PHASES.map((phase) => <option key={phase} value={phase}>{phaseName(phase)}</option>)}
          </select>
        </label>
        <label className="field">Points for a win
          <select value={draft.points ?? 1} onChange={(event) => set({ points: Number(event.target.value) })}>
            <option value={1}>1</option>
            <option value={2}>2</option>
            <option value={0}>0 (doesn't count)</option>
          </select>
        </label>
        <label className="field">Played instead (optional)
          <input type="text" placeholder="Kickball" value={draft.shownAs ?? ""} onChange={(event) => set({ shownAs: event.target.value })} />
        </label>
      </div>
      <label className="field">YouTube link (optional)
        <input type="url" placeholder="https://youtu.be/..." value={draft.video ?? ""} onChange={(event) => set({ video: event.target.value })} />
      </label>
      {problem && <p className="problem" role="alert">{problem}</p>}
      <div className="form-end">
        <button type="submit" className="main-button" disabled={busy}>{busy ? "Saving" : game ? "Save game" : "Add game"}</button>
        {game && <button type="button" className="delete-button" onClick={onDelete}>Delete game</button>}
      </div>
    </form>
  );
};

export default GameForm;
