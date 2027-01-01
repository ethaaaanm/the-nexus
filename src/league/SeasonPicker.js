import React from "react";

/** Hidden until there is more than one season to choose from. */
const SeasonPicker = ({ seasons, season, onPick }) =>
  seasons.length > 1 && (
    <div className="field inline season-picker">
      <label htmlFor="season-picker">Season</label>
      <select id="season-picker" value={season.year} onChange={(event) => onPick(Number(event.target.value))}>
        {seasons.map(({ year }) => <option key={year} value={year}>{year}</option>)}
      </select>
    </div>
  );

export default SeasonPicker;
