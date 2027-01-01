// The league's rules in one place: seasons, sports, winners, records and averages.

export const CURRENT_SEASON = 2025;
export const MONTHS = ["May", "June", "July", "August"];

export const STAT_FIELDS = {
  Basketball: ["Points (PTS)", "Rebounds (REB)", "Assists (AST)", "Blocks (BLK)", "Steals (STL)"],
  Volleyball: ["Serves (SRV)"],
  Softball: ["Hits (H)", "Runs (R)", "At Bats (AB)", "Runs Batted In (RBI)"],
  "Ultimate Frisbee": ["Points (PTS)", "Assists (AST)", "Blocks (BLK)"],
};
export const GAMES_PLAYED = "Games Played (GP)";

// The stats that decide leaderboard order.
const RANKED_BY = {
  ...STAT_FIELDS,
  Softball: ["Hits (H)", "Runs Batted In (RBI)"],
};

/** "Points (PTS)" -> "PTS" */
export const shortStat = (stat) => stat.match(/\((.*?)\)/)?.[1] ?? stat;

export const rankScore = (stats, sport) =>
  (RANKED_BY[sport] ?? []).reduce((sum, stat) => sum + (Number(stats?.[stat]) || 0), 0);

/** Games store "06/13 | 7:00 PM" with the year in its own field. */
export const gameDate = ({ date = "", year }) => {
  const match = date.match(/^\s*(\d{1,2})\/(\d{1,2})(?:\s*\|\s*(\d{1,2}):(\d{2})\s*([AP]M))?/i);
  if (!match) return new Date(NaN);
  const [, month, day, hour = "0", minute = "0", half] = match;
  const hours = half ? (Number(hour) % 12) + (half.toUpperCase() === "PM" ? 12 : 0) : 0;
  return new Date(Number(year || CURRENT_SEASON), month - 1, Number(day), hours, Number(minute));
};

export const sortGames = (games) => [...games].sort((a, b) => gameDate(a) - gameDate(b));

export const gamesInSeason = (games, year) =>
  sortGames(games.filter((game) => Number(game.year) === Number(year)));

/** "19, 25, 15" -> ["19", "25", "15"] */
export const parseScores = (text) => text.split(",").map((score) => score.trim()).filter(Boolean);

const toNumbers = (scores) =>
  (scores ?? []).filter((score) => String(score).trim() !== "").map(Number);

/** 0 or 1 for the winning side, "tie", or null if the result isn't known yet. */
export const winner = ({ sport, team1, team2 }) => {
  const [a, b] = [toNumbers(team1?.scores), toNumbers(team2?.scores)];
  if (!a.length || a.length !== b.length || [...a, ...b].some(Number.isNaN)) return null;

  const sum = (scores) => scores.reduce((total, score) => total + score, 0);
  const setsWon = (mine, theirs) => mine.filter((score, i) => score > theirs[i]).length;
  const [x, y] = sport === "Volleyball" ? [setsWon(a, b), setsWon(b, a)] : [sum(a), sum(b)];

  if (x === y) return "tie";
  return x > y ? 0 : 1;
};

const isNumber = (value) => typeof value === "number" && !Number.isNaN(value);

/** A blank stat means "didn't play". A 0 means "played but didn't score". */
export const hasPlayed = (gameStats) => Object.values(gameStats ?? {}).some(isNumber);

/** "" -> null (didn't play), "0" -> 0, "7" -> 7 */
export const parseStat = (text) => {
  const value = parseInt(text, 10);
  return Number.isNaN(value) ? null : Math.max(0, value);
};

/** { [year]: { [sport]: { "Games Played (GP)": 2, "Points (PTS)": "4.5" } } } */
export const seasonAverages = (playerStats, games) => {
  const totals = {};
  Object.entries(playerStats ?? {}).forEach(([gameId, { sport, ...stats }]) => {
    const game = games.find(({ id }) => id === gameId);
    if (!game || !hasPlayed(stats)) return;
    const season = (totals[game.year] ??= {});
    const entry = (season[sport ?? game.sport] ??= { played: 0, sums: {} });
    entry.played += 1;
    Object.entries(stats).forEach(([stat, value]) => {
      if (isNumber(value)) entry.sums[stat] = (entry.sums[stat] ?? 0) + value;
    });
  });

  const averages = {};
  Object.entries(totals).forEach(([year, sports]) => {
    averages[year] = {};
    Object.entries(sports).forEach(([sport, { played, sums }]) => {
      averages[year][sport] = { [GAMES_PLAYED]: played };
      Object.entries(sums).forEach(([stat, sum]) => {
        averages[year][sport][stat] = (sum / played).toFixed(1);
      });
    });
  });
  return averages;
};
