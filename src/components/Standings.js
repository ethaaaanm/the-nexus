import React from "react";
import { gamePoints, standings } from "../league/league";
import TeamLogo, { teamColor } from "../league/TeamLogo";

const Standings = ({ games, season, teams }) => {
  const rows = standings(games, season);
  const top = rows[0]?.points ?? 0;
  const nameOf = (id) => teams.find((team) => team.id === id)?.name ?? "Unknown team";
  const bonus = rows.filter((row) => row.attendancePoint).map((row) => nameOf(row.id));
  const hasBonusGames = games.some((game) => gamePoints(game) > 1);
  const hasPairs = games.some(({ team1, team2 }) => team1?.ids?.length > 1 || team2?.ids?.length > 1);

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
      <p className="note">
        A win is 1 point{hasBonusGames && ", or 2 in a bonus game"}.
        {hasPairs && " Both teams on the winning side score."}
        {bonus.length > 0 && ` ${bonus.join(" and ")} earned 1 extra point for best attendance.`}
      </p>
    </>
  );
};

export default Standings;
