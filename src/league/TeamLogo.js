import React from "react";
import Genesis from "../res/images/team_genesis.svg";
import Refined from "../res/images/team_refined.svg";

const TEAM_COLORS = { EIK: "#4DA8FF", KLE: "#FF6A4D", PRA: "#AE8CFF", PIS: "#FFC94A", GEN1: "#F2F2F2", REF1: "#EC004C" };
export const teamColor = (id) => TEAM_COLORS[id] ?? "#8A8A8A";

const drawn = {
  // Image: an E whose lower half is a reflection of the top
  EIK: <><path d="M20 16H102L82 36H44V48H84L74 58H20Z" /><path opacity=".45" d="M20 104H102L82 84H44V72H84L74 62H20Z" /></>,
  // Called: a K with its arms spreading out like a voice
  KLE: <path d="M12 16H36V104H12ZM43 60L87 16H111L67 60L111 104H87ZM77 60L111 26V50L101 60L111 70V94Z" />,
  // Action: a P leaning forward with speed lines
  PRA: <path transform="translate(24 0) skewX(-14)" d="M28 16H88L106 34V54L88 72H58V53H80L84 49V40L80 36H51V104H28ZM8 44H21V53H8ZM-2 60H21V69H-2ZM10 76H21V85H10Z" />,
  // Faith: a shield holding an early Christian cross shaped like a P
  PIS: <path fillRule="evenodd" d="M14 12H106V64L60 110L14 64ZM54 24H82L90 32V46L82 54H66V62H88V73H66V90H54V73H32V62H54ZM66 35V43H77L79 41V37L77 35Z" />,
};
const files = { GEN1: Genesis, REF1: Refined };

/** Decorative: always shown beside the team's name. Nothing for a team without a logo. */
const TeamLogo = ({ id, size = 24 }) => {
  if (files[id]) return <img className="team-logo" src={files[id]} alt="" width={size} height={size} />;
  if (!drawn[id]) return null;
  return <svg className="team-logo" viewBox="0 0 120 120" width={size} height={size} fill={teamColor(id)} aria-hidden="true">{drawn[id]}</svg>;
};

export default TeamLogo;
