import React from "react";
import { gameDay, gamePoints, gameSides, gameTime, hasNoTeams, sideTeams, sportName, winner } from "../league/league";
import { sportIcons } from "../league/sportIcons";
import TeamLogo from "../league/TeamLogo";

/** Each team's logo beside its own name: "[logo] Eikon + [logo] Praxis". The losing side goes without. */
const Side = ({ side, teams, logos = true }) => {
  const ids = sideTeams(side);
  if (!ids.length) return "To be decided";
  return ids.map((id, index) => (
    <React.Fragment key={id}>
      {index > 0 && " + "}
      <span className="team">{logos && <TeamLogo id={id} />}{teams.find((team) => team.id === id)?.name ?? "Unknown team"}</span>
    </React.Fragment>
  ));
};

/** ["73"], ["60"] -> ["73-60"]. Volleyball has one for each set. */
const scorePairs = (mine, theirs) =>
  (mine?.scores ?? []).map((score, index) => `${score}-${theirs?.scores?.[index] ?? "?"}`);

const label = (game) => {
  if (gamePoints(game) === 0) return `${game.phase || "Practice"}, doesn't count`;
  if (gamePoints(game) > 1) return `Bonus, ${gamePoints(game)} points`;
  return game.phase && game.phase !== "Regular season" ? game.phase : "";
};

const GameRow = ({ game, teams }) => {
  const { sport, video } = game;
  const sides = gameSides(game);
  const result = winner(game);
  const decided = result === 0 || result === 1;
  const [main, other] = result === 1 ? [sides[1], sides[0]] : sides;
  const scores = scorePairs(main, other);
  const mixed = gamePoints(game) === 0 && hasNoTeams(game);
  const name = sportName(game);
  const when = [name, [gameDay(game), result === null && gameTime(game)].filter(Boolean).join(" at "), label(game)];

  return (
    <div className="game-row">
      <img src={sportIcons[sport]} alt="" />
      <div>
        <p className="game-main">{mixed ? "Mixed teams" : <Side side={main} teams={teams} />}</p>
        {!mixed && <p className="game-other">{decided ? "beat" : result === "tie" ? "tied" : "vs"} <Side side={other} teams={teams} logos={!decided} /></p>}
        {scores.length > 0 && (
          <p className="game-score">
            {scores.map((pair, index) => (
              <React.Fragment key={index}>{index > 0 && ", "}<span>{pair}</span></React.Fragment>
            ))}
          </p>
        )}
        <p className="game-when">{when.filter(Boolean).join(" · ")}</p>
      </div>
      {video && (
        <a className="watch" href={video} aria-label={`Watch ${name}, ${gameDay(game)}`}>
          <svg width="12" height="14" viewBox="0 0 12 14" aria-hidden="true"><path d="M0 0L12 7L0 14Z" /></svg>Watch
        </a>
      )}
    </div>
  );
};

export default GameRow;
