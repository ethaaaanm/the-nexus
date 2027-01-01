import React from "react";
import { gameSides, sideTeams, winner } from "../league/league";
import { sportIcons } from "../league/sportIcons";
import { FaPlay } from "react-icons/fa";

import "./home.css";

// `teams` is null while the team list is still loading.
const ScheduleItem = ({ game, teams, records = {} }) => {
  const { sport, date, video } = game;
  const sides = gameSides(game);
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
              const sideList = sideTeams(side).map((id) => teams?.find((team) => team.id === id));
              const found = sideList.length > 0 && sideList.every(Boolean);
              const scores = side.scores?.length ? side.scores : result === null ? [] : [result === "tie" ? "T" : result === index ? "W" : "L"];
              return found ? (
                <div className="team-bar" key={index}>
                  <div className={`team-row ${resultClass(index)}`}>
                    <div className="team-details">
                      <div className="team-info-row">
                        <p className="team-name">{sideList.map((team) => team.name).join(" + ")}</p>
                        {sideList.length === 1 && <p className="team-abbrev">{sideList[0].abbrev}</p>}
                      </div>
                      <p className="team-record">
                        {sideList.map((team) => records[team.id]).filter(Boolean).join(" / ")}
                      </p>
                    </div>
                  </div>
                  {scores.length > 0 && (
                    <div className="team-score-row">
                      {scores.map((score, scoreIndex) => (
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