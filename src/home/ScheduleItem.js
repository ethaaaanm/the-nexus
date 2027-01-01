import React from "react";
import { winner } from "../league/league";
import { sportIcons } from "../league/sportIcons";
import { FaPlay } from "react-icons/fa";

import "./home.css";

// `teams` is null while the team list is still loading.
const ScheduleItem = ({ game, teams }) => {
  const { sport, date, video } = game;
  const sides = [game.team1, game.team2];
  const result = winner(game);

  const resultClass = (index) => {
    if (result === "tie") return "team-draw";
    return result === null || result === index ? "" : "team-loser";
  };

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
            {sides.map((side, index) => {
              const team = teams?.find(({ id }) => id === side.id);
              return team ? (
                <div className="team-bar" key={index}>
                  <div className={`team-row ${resultClass(index)}`}>
                    <div className="team-details">
                      <div className="team-info-row">
                        <p className="team-name">{team.name}</p>
                        <p className="team-abbrev">{team.abbrev}</p>
                      </div>
                      <p className="team-record">
                        {side.recordAtTime || team.record}
                      </p>
                    </div>
                  </div>
                  {side.scores?.length > 0 && (
                    <div className="team-score-row">
                      {side.scores.map((score, scoreIndex) => (
                        <p key={scoreIndex} className={`team-score ${resultClass(index)}`}>{score}</p>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="team-row" key={index}>
                  <p>{teams ? "Team not found" : "Loading"}</p>
                </div>
              );
            })}
          </div>
          {/* Play Button */}
          {video && (
            <button aria-label={`Watch ${sport}, ${date}`} className="play-button" onClick={() => window.open(video, "_blank")}>
              <FaPlay className="play-icon" />
            </button>
          )}
        </div>
        {/* Play Button */}
        {video && (
          <button aria-label={`Watch ${sport}, ${date}`} className="play-button-mobile" onClick={() => window.open(video, "_blank")}>
            <FaPlay className="play-icon" />
          </button>
        )}
      </div>
    </div>
  );
};

export default ScheduleItem;