import React, { useState } from "react";
import { collection, doc, writeBatch } from "firebase/firestore";
import { db } from "../firebaseConfig";

const newTeam = { name: "", abbrev: "" };

/** Choose a season's teams and attendance, start a new season, or change the current one. */
const SeasonSection = ({ seasons, season, teams }) => {
  const nextYear = seasons[0].year + 1;
  const [year, setYear] = useState(season.year);
  const startFrom = (value) => seasons.find((item) => item.year === value) ?? { teamIds: [] };
  const [draft, setDraft] = useState(startFrom(season.year));
  const [team, setTeam] = useState(newTeam);
  const set = (changes) => setDraft((previous) => ({ ...previous, ...changes }));

  const changeYear = (value) => {
    setYear(value);
    setDraft(startFrom(value));
  };
  const toggleTeam = (id) =>
    set({ teamIds: draft.teamIds.includes(id) ? draft.teamIds.filter((other) => other !== id) : [...draft.teamIds, id] });

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (Boolean(team.name.trim()) !== Boolean(team.abbrev.trim())) return alert("A new team needs a name and an abbreviation.");
    if (!window.confirm(`Save the ${year} season?`)) return undefined;

    const batch = writeBatch(db);
    const teamIds = [...draft.teamIds];
    if (team.name.trim()) {
      const ref = doc(collection(db, "teams"));
      batch.set(ref, { name: team.name.trim(), abbrev: team.abbrev.trim().toUpperCase() });
      teamIds.push(ref.id);
    }
    batch.set(doc(db, "seasons", String(year)), {
      year, teamIds, attendance: draft.attendance ?? {}, current: Boolean(draft.current),
    });
    // Only one season can be current.
    if (draft.current) {
      seasons.filter((item) => item.year !== year && item.current)
        .forEach((item) => batch.set(doc(db, "seasons", String(item.year)), { current: false }, { merge: true }));
    }
    try {
      await batch.commit();
    } catch (error) {
      console.error("Error saving season:", error);
      return alert("The season wasn't saved. Try again.");
    }
    return window.location.reload();
  };

  return (
    <form className="add-schedule season-section" onSubmit={handleSubmit}>
      <h2 className="schedule-update-title">Season</h2>
      <label htmlFor="edit-season">Season to edit:</label>
      <select id="edit-season" value={year} onChange={(e) => changeYear(Number(e.target.value))}>
        <option value={nextYear}>{nextYear} (new)</option>
        {seasons.map((item) => <option key={item.year} value={item.year}>{item.year}</option>)}
      </select>

      <label className="season-check">
        <input type="checkbox" checked={Boolean(draft.current)} onChange={(e) => set({ current: e.target.checked })} />
        Show this season first on the site
      </label>

      <p>Teams, and their total attendance for the season:</p>
      {teams.map(({ id, name }) => (
        <div key={id} className="season-team">
          <label className="season-check">
            <input type="checkbox" checked={draft.teamIds.includes(id)} onChange={() => toggleTeam(id)} /> {name}
          </label>
          {draft.teamIds.includes(id) && (
            <input
              type="number"
              min={0}
              aria-label={`${name} attendance`}
              value={draft.attendance?.[id] ?? ""}
              onChange={(e) => set({ attendance: { ...draft.attendance, [id]: Number(e.target.value) } })}
            />
          )}
        </div>
      ))}

      <label htmlFor="new-team">New team name (optional):</label>
      <input id="new-team" type="text" value={team.name} onChange={(e) => setTeam({ ...team, name: e.target.value })} />
      <label htmlFor="new-team-abbrev">New team abbreviation:</label>
      <input id="new-team-abbrev" type="text" maxLength={4} value={team.abbrev} onChange={(e) => setTeam({ ...team, abbrev: e.target.value })} />

      <button type="submit">Save Season</button>
    </form>
  );
};

export default SeasonSection;
