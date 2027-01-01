// The league's rules in one place: seasons, sports, winners, records and averages.

// Used until the seasons list loads, or if there isn't one yet.
export const FALLBACK_SEASON = { year: 2025, teamIds: ["GEN1", "REF1"], current: true };
export const MONTHS = ["May", "June", "July", "August"];
export const PHASES = ["Regular season", "Bonus", "Pre-season", "Pre-shuffle", "Post-shuffle"];

export const SPORTS = ["Softball", "Basketball", "Ultimate Frisbee", "Volleyball"];

/** Saved games say "Bonus"; everyone sees "Playoffs". */
export const phaseName = (phase) => (phase === "Bonus" ? "Playoffs" : phase);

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
  return new Date(Number(year || FALLBACK_SEASON.year), month - 1, Number(day), hours, Number(minute));
};

export const sortGames = (games) => [...games].sort((a, b) => gameDate(a) - gameDate(b));

export const gamesInSeason = (games, year) =>
  sortGames(games.filter((game) => Number(game.year) === Number(year)));

const toNumbers = (scores) =>
  (scores ?? []).filter((score) => String(score).trim() !== "").map(Number);

/** A side is one team ({ id }) or several playing together ({ ids }). */
export const sideTeams = (side) => side?.ids ?? (side?.id ? [side.id] : []);
export const gameSides = ({ team1, team2 }) => [team1, team2];

const savedWinner = (value) => ([0, 1, "tie"].includes(value) ? value : null);

/**
 * 0 or 1 for the winning side, "tie", or null if the result isn't known yet.
 * Scores decide it. `winner` is only for games where the scores weren't kept.
 */
export const winner = ({ sport, team1, team2, winner: saved }) => {
  const [a, b] = [toNumbers(team1?.scores), toNumbers(team2?.scores)];
  if (!a.length || a.length !== b.length || [...a, ...b].some(Number.isNaN)) return savedWinner(saved);

  const sum = (scores) => scores.reduce((total, score) => total + score, 0);
  const setsWon = (mine, theirs) => mine.filter((score, i) => score > theirs[i]).length;
  const [x, y] = sport === "Volleyball" ? [setsWon(a, b), setsWon(b, a)] : [sum(a), sum(b)];

  if (x === y) return "tie";
  return x > y ? 0 : 1;
};

/** "Kickball" when it was played in place of softball. Stats still use `sport`. */
export const sportName = ({ sport, shownAs }) => shownAs || sport;

/** Pre-season games are played by mixed groups, before there are teams. */
export const hasNoTeams = (game) => gameSides(game).every((side) => sideTeams(side).length === 0);

/** Points for winning this game: 2 in the bonus round, 0 if it doesn't count. */
export const gamePoints = ({ points }) => Number(points ?? 1);

const addResult = (record, side, result) => {
  if (result === "tie") record.ties += 1;
  else if (result === side) record.wins += 1;
  else record.losses += 1;
};
const newRecord = () => ({ wins: 0, losses: 0, ties: 0 });
export const formatRecord = ({ wins, losses, ties }) => `${wins}-${losses}-${ties}`;

/**
 * Each team's record just after each game: { gameId: { teamId: "1-0-0" } }.
 * Games that don't count (pre-season) keep their own separate record.
 */
export const recordsAfterGames = (games) => {
  const running = { counts: {}, practice: {} };
  const after = {};
  sortGames(games).forEach((game) => {
    const result = winner(game);
    if (result === null) return;
    const records = running[gamePoints(game) > 0 ? "counts" : "practice"];
    after[game.id] = {};
    gameSides(game).forEach((side, index) => sideTeams(side).forEach((id) => {
      addResult((records[id] ??= newRecord()), index, result);
      after[game.id][id] = formatRecord(records[id]);
    }));
  });
  return after;
};

/** One bonus point for the team with the most attendance. Tied teams each get it. */
export const attendanceWinners = (attendance) => {
  const totals = Object.entries(attendance ?? {}).filter(([, total]) => Number(total) > 0);
  const most = Math.max(...totals.map(([, total]) => Number(total)));
  return totals.filter(([, total]) => Number(total) === most).map(([id]) => id);
};

/** The season table, best team first. Every team on the winning side gets the points. */
export const standings = (games, { teamIds = [], attendance } = {}) => {
  const rows = Object.fromEntries(teamIds.map((id) => [id, { id, ...newRecord(), gamePoints: 0 }]));
  games.filter((game) => gamePoints(game) > 0).forEach((game) => {
    const result = winner(game);
    if (result === null) return;
    gameSides(game).forEach((side, index) => sideTeams(side).forEach((id) => {
      const row = rows[id];
      if (!row) return;
      addResult(row, index, result);
      if (result === index) row.gamePoints += gamePoints(game);
    }));
  });
  const bonus = attendanceWinners(attendance);
  return Object.values(rows)
    .map((row) => {
      const attendancePoint = bonus.includes(row.id) ? 1 : 0;
      return { ...row, attendancePoint, points: row.gamePoints + attendancePoint, record: formatRecord(row) };
    })
    .sort((a, b) => b.points - a.points || b.wins - a.wins || a.losses - b.losses);
};

const sameResult = (a, b) => a.points === b.points && a.wins === b.wins && a.losses === b.losses;

/** The season table with each team's place. Tied teams share one; there is none until a game is played. */
export const placedStandings = (games, season) => {
  const rows = standings(games, season);
  const started = rows.some(({ wins, losses, ties }) => wins + losses + ties > 0);
  return rows.map((row) => ({
    ...row,
    place: started ? rows.findIndex((other) => sameResult(other, row)) + 1 : null,
    shortRecord: row.record.replace(/-0$/, ""),
  }));
};

/** 1 -> "1st" */
export const formatPlace = (place) => ["1st", "2nd", "3rd"][place - 1] ?? `${place}th`;

/** Every season's team: { 2025: "GEN1", 2026: "PRA" }. Older players have one `teamID`, which was for 2025. */
export const playerTeams = ({ teams, teamID }) => teams ?? (teamID ? { 2025: teamID } : {});

/** Players can change teams between seasons, or miss one. */
export const playerTeam = (player, year) => playerTeams(player)[year];

/** Captains are saved by season: { 2026: true }. Only counts if they had a team that year. */
export const isCaptain = (player, year) => Boolean(player.captain?.[year] && playerTeam(player, year));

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

// A game can still be "next" while it's being played.
const GAME_LENGTH = 3 * 60 * 60 * 1000;

/** Games still to be played, soonest first. */
export const upcomingGames = (games, now = new Date()) =>
  sortGames(games.filter((game) => winner(game) === null && gameDate(game).getTime() + GAME_LENGTH > now.getTime()));

/** True once every game that counts has a result. */
export const seasonFinished = (games) => {
  const counting = games.filter((game) => gamePoints(game) > 0);
  return counting.length > 0 && counting.every((game) => winner(game) !== null);
};

/** "Aug 21", or "Friday, Aug 21" with the weekday. Falls back to what was typed. */
export const gameDay = (game, weekday) => {
  const day = gameDate(game);
  return Number.isNaN(day.getTime())
    ? game.date ?? ""
    : day.toLocaleDateString("en-US", { month: "short", day: "numeric", weekday });
};

/** "6:30 PM", or "" if no time was given. */
export const gameTime = ({ date = "" }) => date.match(/\d{1,2}:\d{2}\s*[AP]M/i)?.[0] ?? "";
