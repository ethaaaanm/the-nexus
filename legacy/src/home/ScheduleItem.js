import React, { useEffect, useState } from "react";
import { loadData } from "../data";
import { getLosingTeam } from "./gameResult";
import UltimateIcon from "../res/images/ic_ultimate.svg";
import SoftballIcon from "../res/images/ic_softball.svg";
import BasketballIcon from "../res/images/ic_basketball.svg";
import VolleyballIcon from "../res/images/ic_volleyball.svg";
import Refined from "../res/images/team_refined.svg";
import Genesis from "../res/images/team_genesis.svg";
import { FaPlay } from "react-icons/fa";

import "./home.css";

const sportIcons = {
  "Ultimate Frisbee": UltimateIcon,
  Softball: SoftballIcon,
  Basketball: BasketballIcon,
  Volleyball: VolleyballIcon,
};

const teamIcons = {
  genesis: Genesis,
  refined: Refined,
};

const ScheduleItem = ({ sport, date, teams, winner, video }) => {
  const [teamData, setTeamData] = useState([null, null])
  const [loading, setLoading] = useState(true);


  useEffect(() => {
    const fetchTeamDetails = async () => {
      try {
        const allTeams = await loadData("teams");
        setTeamData(teams.map(({ id }) => allTeams.find((team) => team.id === id) || null));
      } catch (error) {
        console.error("Error fetching teams:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchTeamDetails();
  }, [teams]);

  const losingTeam = getLosingTeam(sport, teams, winner);

  return (
    <div className="schedule-item">
      <div className="schedule-item-content">
        {/* Row 1: Sport Title and Date */}
        <div className="row-top">
          <div className="sport-title-wrapper">
            <img src={sportIcons[sport]} alt={`${sport} icon`} className="sport-icon" />
            <div className="sport-title-mobile">
              <h3 className="sport-title">{sport}</h3>
              <h4 className="schedule-date-mobile">{date}</h4>
            </div>
          </div>
          <p className="schedule-date">{date}</p>
        </div>

        {/* Row 2: Team Info */}
        <div className="row-bottom">
          <div className="teams-info">
            {teamData.map((team, index) => (
              team ? (
                <div className="team-bar">
                  <div className={`team-row ${losingTeam === index ? "team-loser" : losingTeam === -1 ? "team-draw" : ""}`} key={team.id}>
                    {/* <img
                      src={teamIcons[team.name.toLowerCase()] || "default-icon.png"}
                      alt={`${team.name} logo`}
                      className="team-icon"
                    /> */}
                    <div className="team-details">
                      <div className="team-info-row">
                        <p className="team-name">{team.name}</p>
                        <p className="team-abbrev">{team.abbrev}</p>
                      </div>
                      <p className="team-record">
                        {teams[index].recordAtTime || team.record}
                      </p>
                    </div>
                  </div>
                  {teams[index].scores && teams[index].scores.length > 0 && (
                    <div className="team-score-row">
                      {teams[index].scores.map((score, scoreIndex) => (
                        <p key={scoreIndex} className={`team-score ${losingTeam === index ? "team-loser" : losingTeam === -1 ? "team-draw" : ""}`}>{score}</p>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="team-row" key={index}>
                  <p>{loading ? "Loading" : "Team not found"}</p>
                </div>
              )
            ))}
          </div>
          {/* Play Button */}
          {video && (
            <button className="play-button" onClick={() => window.open(video, "_blank")}>
              <FaPlay className="play-icon" />
            </button>
          )}
        </div>
        {/* Play Button */}
        {video && (
          <button className="play-button-mobile" onClick={() => window.open(video, "_blank")}>
            <FaPlay className="play-icon" />
          </button>
        )}
      </div>
    </div>
  );
};

export default ScheduleItem;