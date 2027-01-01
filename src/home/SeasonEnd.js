import React from "react";
import { seasonFinished, standings } from "../league/league";
import photo from "../res/images/trophy.webp";
import smallPhoto from "../res/images/trophy_small.webp";

/** Who won, once every result is in. */
const SeasonEnd = ({ games, season, teams }) => {
  if (!seasonFinished(games)) return null;
  const rows = standings(games, season);
  const champions = rows.filter((row) => row.points === rows[0].points);
  const names = champions.map(({ id }) => teams.find((team) => team.id === id)?.name ?? "Unknown team");
  const points = `${rows[0].points} ${rows[0].points === 1 ? "point" : "points"}`;
  const shared = champions.length > 1;

  return (
    <section className="hero home-hero">
      <picture>
        <source media="(max-width: 800px)" srcSet={smallPhoto} />
        <img className="hero-photo" src={photo} alt="A player on a teammate's shoulders lifts The Nexus championship trophy while friends cheer" />
      </picture>
      <div className="wrap">
        <h2>Congratulations to {names.join(" and ")} for {shared ? "sharing" : "winning"} the {season.year} season of The Nexus</h2>
        <p className="hero-note">
          {shared ? `They finished level on ${points}.` : `They finished with ${points} and a record of ${rows[0].record.replace(/-0$/, "")}.`}
        </p>
      </div>
    </section>
  );
};

export default SeasonEnd;
