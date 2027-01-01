import React from "react";
import { isCaptain } from "./league";

/** " (C)" after a captain's name or team. Nothing for everyone else. */
const CaptainMark = ({ player, year }) =>
  isCaptain(player, year) && <>{" "}<abbr className="captain" title="Captain">(C)</abbr></>;

export default CaptainMark;
