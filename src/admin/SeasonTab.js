import React, { useState } from "react";
import { collection, doc, writeBatch } from "firebase/firestore";
import { db } from "../firebaseConfig";
import TeamLogo from "../league/TeamLogo";

const SeasonForm = ({ year, start, teams, seasons, isNew, save, setUnsaved, onSaved }) => {
  const [teamIds, setTeamIds] = useState(start.teamIds ?? []);
  const [attendance, setAttendance] = useState(start.attendance ?? {});
  const [current, setCurrent] = useState(Boolean(start.current));
  const [edits, setEdits] = useState({}); // names typed for a team, new ones included
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const change = (action) => { setUnsaved(true); action(); };
  const valueOf = (id, field) => edits[id]?.[field] ?? teams.find((team) => team.id === id)?.[field] ?? "";
  const edit = (id, field, value) => change(() => setEdits({ ...edits, [id]: { ...edits[id], [field]: value } }));
  const addTeam = (value) => change(() => setTeamIds([...teamIds, value === "new" ? doc(collection(db, "teams")).id : value]));

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (teamIds.length < 2) return setProblem("A season needs at least two teams.");
    if (teamIds.some((id) => !valueOf(id, "name").trim() || !valueOf(id, "abbrev").trim())) return setProblem("Every team needs a name and a short name.");
    setProblem("");
    setBusy(true);
    const saved = await save(async () => {
      const batch = writeBatch(db);
      teamIds.filter((id) => edits[id]).forEach((id) => batch.set(doc(db, "teams", id), {
        name: valueOf(id, "name").trim(), abbrev: valueOf(id, "abbrev").trim().toUpperCase(),
      }, { merge: true }));
      batch.set(doc(db, "seasons", String(year)), {
        year, teamIds, current, attendance: Object.fromEntries(Object.entries(attendance).filter(([id, total]) => teamIds.includes(id) && total > 0)),
      });
      // Only one season can be first.
      if (current) {
        seasons.filter((item) => item.year !== year && item.current)
          .forEach((item) => batch.set(doc(db, "seasons", String(item.year)), { current: false }, { merge: true }));
      }
      await batch.commit();
    }, ["teams", "seasons"], `${year} season saved.`);
    setBusy(false);
    if (saved) onSaved();
    return undefined;
  };

  const others = teams.filter(({ id }) => !teamIds.includes(id));
  return (
    <form className="admin-form" onSubmit={handleSubmit} noValidate>
      <div className="team-lines">
        {teamIds.map((id) => {
          const name = valueOf(id, "name") || "New team";
          return (
            <div key={id} className="team-line" role="group" aria-label={name}>
              <span className="team-line-logo"><TeamLogo id={id} size={32} /></span>
              <label className="field grow">Name<input type="text" value={valueOf(id, "name")} onChange={(event) => edit(id, "name", event.target.value)} /></label>
              <label className="field">Short name<input type="text" maxLength={4} value={valueOf(id, "abbrev")} onChange={(event) => edit(id, "abbrev", event.target.value)} /></label>
              <label className="field">Attendance
                <input type="number" min={0} value={attendance[id] ?? ""} onChange={(event) => change(() => setAttendance({ ...attendance, [id]: Number(event.target.value) }))} />
              </label>
              <button type="button" className="text-button" aria-label={`Take ${name} out of ${year}`} onClick={() => change(() => setTeamIds(teamIds.filter((other) => other !== id)))}>Take out</button>
            </div>
          );
        })}
      </div>
      <label className="field short">Add a team
        <select value="" onChange={(event) => addTeam(event.target.value)}>
          <option value="">Choose a team</option>
          <option value="new">New team</option>
          {others.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label>
      <label className="check"><input type="checkbox" checked={current} onChange={(event) => change(() => setCurrent(event.target.checked))} />Show this season first on the site</label>
      <p className="hint">The team with the most attendance gets 1 extra point.</p>
      {problem && <p className="problem" role="alert">{problem}</p>}
      <div className="form-end"><button type="submit" className="main-button" disabled={busy}>{busy ? "Saving" : isNew ? `Start ${year} season` : "Save season"}</button></div>
    </form>
  );
};

const SeasonTab = ({ teams, seasons, season, save, setUnsaved, canLeave, pickSeason }) => {
  const [adding, setAdding] = useState(false);
  const nextYear = seasons[0].year + 1;
  const year = adding ? nextYear : season.year;
  return (
    <section>
      <div className="list-tools">
        <button type="button" className="main-button" onClick={() => { if (canLeave()) setAdding(!adding); }}>{adding ? "Cancel" : `Start ${nextYear}`}</button>
      </div>
      <div className="group">
        <h2>{year} season</h2>
        <SeasonForm
          key={year} year={year} isNew={adding} start={adding ? { teamIds: seasons[0].teamIds } : season}
          teams={teams} seasons={seasons} save={save} setUnsaved={setUnsaved}
          onSaved={() => { setAdding(false); pickSeason(year); }}
        />
      </div>
    </section>
  );
};

export default SeasonTab;
