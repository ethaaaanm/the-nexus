import React from "react";
import { standings } from "../league/league";
import TeamLogo, { teamColor } from "../league/TeamLogo";

const Standings = ({ games, season, teams }) => {
  const rows = standings(games, season);
  const top = rows[0]?.points ?? 0;
  const nameOf = (id) => teams.find((team) => team.id === id)?.name ?? "Unknown team";

  return (
    <>
      {rows.map((row) => (
        <div key={row.id} className="standing">
          <div className="standing-line">
            <TeamLogo id={row.id} size={36} />
            <span className="standing-name">{nameOf(row.id)}</span>
            <span className="standing-record">{row.record.replace(/-0$/, "")}</span>
            <span className="standing-points">{row.points} {row.points === 1 ? "pt" : "pts"}</span>
          </div>
          <div className="standing-bar" aria-hidden="true">
            <div style={{ width: `${top ? (row.points / top) * 100 : 0}%`, background: teamColor(row.id) }} />
          </div>
        </div>
      ))}
    </>
  );
};

export default Standings;
