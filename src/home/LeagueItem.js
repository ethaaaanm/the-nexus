import React from "react";
import { GAMES_PLAYED, STAT_FIELDS, shortStat } from "../league/league";
import { sportIcons } from "../league/sportIcons";
import { useNavigate } from "react-router-dom";
import { IoIosArrowForward } from "react-icons/io";

import "./home.css";

const LeagueItem = ({ sport, teams, topPlayers = [] }) => {
  const navigate = useNavigate();

  return (
    <div className="league-item">
      <div className="row-top">
        <div className="sport-title-wrapper">
          <img src={sportIcons[sport]} alt={`${sport} icon`} className="sport-icon" />
          <h3 className="sport-title">{sport} Leaders</h3>
        </div>
      </div>

      <div className="player-list1">
        {topPlayers.length > 0 ? (
          topPlayers.map((player, index) => {
            const teamAbrev = teams.find(t => t.id === player.teamID)?.abbrev || "Unknown";

            return (
              <div key={index} className="player-row">
                <div className="rank">{index + 1}</div>
                <div className="player-info">
                  <div className="top-row">
                    <span className="player-name">{player.playerName}</span>
                    <span className="player-team">{teamAbrev}</span>
                  </div>
                  <span className="player-stat">
                    {[GAMES_PLAYED, ...STAT_FIELDS[sport]].map(shortStat)
                      .map((stat) => `${player.stats[stat] || 0} ${stat}`)
                      .join(", ")}
                  </span>
                </div>
              </div>
            );
          })
        ) : (
          <p>No stats available</p>
        )}
      </div>

      {/* See All Button */}
      <div className="see-all-wrapper">
        <button
          className="see-all-button"
          onClick={() => {
            navigate("/stats", { state: { selectedSport: sport } });
            window.scrollTo(0, 0);
          }}
        >
          See All
          <IoIosArrowForward className="arrow-icon" />
        </button>
      </div>
    </div>
  );
};

export default LeagueItem;
