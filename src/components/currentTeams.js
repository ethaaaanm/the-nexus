import React from "react";

import "../home/home.css";

const parseRecord = (record = "") => {
  const [wins, losses, ties] = record.split("-").map(Number);
  return { wins, losses, ties };
};

const findLosingTeam = (teams) => {
  if (teams.length < 2) return null;

  const [team1, team2] = teams;
  const record1 = parseRecord(team1.record);
  const record2 = parseRecord(team2.record);

  // Determine worse team based on wins and losses
  if (record1.wins < record2.wins) return team1.id;
  if (record2.wins < record1.wins) return team2.id;
  if (record1.losses > record2.losses) return team1.id;
  if (record2.losses > record1.losses) return team2.id;

  return null; // If records are identical
};

const CurrentTeams = ({ teams }) => {
  const losingTeamId = findLosingTeam(teams);

  return (
    <div className="current-teams">
      {teams.map((team) => (
        <div
          key={team.id}
          className={`team-row ${team.id === losingTeamId ? "losing-team" : ""}`}
        >
          <div className="team-details">
            <div className="team-info-row">
              <p className="team-name">{team.name}</p>
              <p className="team-abbrev">{team.abbrev}</p>
            </div>
            <p className="team-record">{team.record}</p>
          </div>
        </div>
      ))}
    </div>
  );
};

export default CurrentTeams;
