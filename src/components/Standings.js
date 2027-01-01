import React from "react";
import { standings } from "../league/league";
import "../home/home.css";
import "../league/season.css";

const Standings = ({ games, season, teams }) => {
  const rows = standings(games, season);
  const top = rows[0]?.points;
  const usesPoints = rows.some((row) => row.points !== row.wins);
  const bonus = rows.filter((row) => row.attendancePoint);
  const nameOf = (id) => teams.find((team) => team.id === id)?.name ?? "Unknown";

  return (
    <div className="current-teams">
      {rows.map((row) => (
        <div key={row.id} className={`team-row ${row.points < top ? "losing-team" : ""}`}>
          <div className="team-details">
            <div className="team-info-row">
              <p className="team-name">{nameOf(row.id)}</p>
              <p className="team-abbrev">{teams.find((team) => team.id === row.id)?.abbrev}</p>
            </div>
            <p className="team-record">{usesPoints ? `${row.points} pts, ${row.record}` : row.record}</p>
          </div>
        </div>
      ))}
      {bonus.length > 0 && (
        <p className="standings-note">
          Includes 1 bonus point for best attendance: {bonus.map((row) => nameOf(row.id)).join(", ")}.
        </p>
      )}
    </div>
  );
};

export default Standings;
