import fs from "fs";
import path from "path";
import { attendanceWinners, formatPlace, placedStandings, gameDate, gameDay, gameTime, gamesInSeason, gamePoints, hasPlayed, isCaptain, parseStat, playerTeam, playerTeams, rankScore, recordsAfterGames, seasonAverages, shortStat, seasonFinished, sideTeams, sortGames, standings, upcomingGames, winner } from "./league";

const game = (sport, a, b) => ({ sport, team1: { scores: a }, team2: { scores: b } });

describe("winner", () => {
  test("highest score wins", () => {
    expect(winner(game("Softball", ["7"], ["10"]))).toBe(1);
    expect(winner(game("Basketball", ["78"], ["68"]))).toBe(0);
  });
  test("compares scores as numbers, not text", () => {
    expect(winner(game("Ultimate Frisbee", ["9"], ["12"]))).toBe(1);
  });
  test("ignores season records, so an underdog can win", () => {
    const upset = game("Softball", ["12"], ["10"]);
    upset.team1.recordAtTime = "1-5-0";
    upset.team2.recordAtTime = "5-1-0";
    expect(winner(upset)).toBe(0);
  });
  test("volleyball goes to most sets, even with fewer total points", () => {
    expect(winner(game("Volleyball", ["25", "10", "15"], ["23", "25", "13"]))).toBe(0);
  });
  test("other sports add up the periods", () => {
    expect(winner(game("Basketball", ["10", "10", "30"], ["12", "12", "12"]))).toBe(0);
  });
  test("handles ties and unknown results", () => {
    expect(winner(game("Softball", ["5"], ["5"]))).toBe("tie");
    expect(winner(game("Softball", [], []))).toBeNull();
    expect(winner(game("Softball", [""], [""]))).toBeNull();
    expect(winner(game("Softball", ["5"], []))).toBeNull();
    expect(winner(game("Softball", ["5"], ["x"]))).toBeNull();
    expect(winner({ sport: "Softball" })).toBeNull();
  });
});

describe("dates", () => {
  test("reads the saved date format", () => {
    expect(gameDate({ date: "06/13 | 7:00 PM", year: "2025" })).toEqual(new Date(2025, 5, 13, 19, 0));
    expect(gameDate({ date: "06/13 | 12:15 AM", year: "2025" })).toEqual(new Date(2025, 5, 13, 0, 15));
    expect(gameDate({ date: "06/13", year: "2025" })).toEqual(new Date(2025, 5, 13));
  });
  test("sorts across years and doesn't change the original list", () => {
    const games = [{ id: "b", date: "05/08 | 7:00 PM", year: "2026" }, { id: "a", date: "08/22 | 7:00 PM", year: "2025" }];
    expect(sortGames(games).map(({ id }) => id)).toEqual(["a", "b"]);
    expect(games[0].id).toBe("b");
  });
  test("keeps seasons apart, whether the year is text or a number", () => {
    const games = [{ id: "a", date: "06/06", year: "2025" }, { id: "b", date: "06/05", year: 2026 }];
    expect(gamesInSeason(games, 2025).map(({ id }) => id)).toEqual(["a"]);
    expect(gamesInSeason(games, "2026").map(({ id }) => id)).toEqual(["b"]);
  });
});

describe("stats", () => {
  const games = [
    { id: "g1", year: "2025", sport: "Basketball" },
    { id: "g2", year: "2025", sport: "Basketball" },
    { id: "g3", year: "2026", sport: "Basketball" },
  ];
  const PTS = "Points (PTS)";

  test("a blank isn't a game played, but a zero is", () => {
    expect(hasPlayed({})).toBe(false);
    expect(hasPlayed({ [PTS]: null })).toBe(false);
    expect(hasPlayed({ [PTS]: 0 })).toBe(true);
    expect([parseStat(""), parseStat("0"), parseStat("7"), parseStat("-3")]).toEqual([null, 0, 7, 0]);
  });
  test("averages count scoreless games and skip missed ones", () => {
    const played = (value) => ({ sport: "Basketball", [PTS]: value });
    expect(seasonAverages({ g1: played(10), g2: played(0) }, games)[2025].Basketball)
      .toEqual({ "Games Played (GP)": 2, [PTS]: "5.0" });
    expect(seasonAverages({ g1: played(10), g2: played(null) }, games)[2025].Basketball)
      .toEqual({ "Games Played (GP)": 1, [PTS]: "10.0" });
  });
  test("averages keep seasons apart and ignore deleted games", () => {
    const stats = { g1: { sport: "Basketball", [PTS]: 10 }, g3: { sport: "Basketball", [PTS]: 20 }, gone: { sport: "Basketball", [PTS]: 99 } };
    const result = seasonAverages(stats, games);
    expect(result[2025].Basketball[PTS]).toBe("10.0");
    expect(result[2026].Basketball[PTS]).toBe("20.0");
  });
  test("games played and at bats don't affect ranking", () => {
    const stats = { "Games Played (GP)": 9, "At Bats (AB)": 50, "Runs (R)": 4, "Hits (H)": "2.0", "Runs Batted In (RBI)": "1.5" };
    expect(rankScore(stats, "Softball")).toBe(3.5);
    expect(rankScore(undefined, "Softball")).toBe(0);
  });
  test("small helpers", () => {
    expect(shortStat("Runs Batted In (RBI)")).toBe("RBI");
  });
});

describe("standings", () => {
  const read = (file) => JSON.parse(fs.readFileSync(path.join(__dirname, "../..", file), "utf8"));
  const season = read("tests/season-2026.json");
  const table = (rows) => rows.map(({ id, points, record }) => [id, points, record]);

  test("2026 matches the league spreadsheet before the attendance point", () => {
    const rows = standings(season.games, { teamIds: ["EIK", "KLE", "PIS", "PRA"] });
    expect(table(rows)).toEqual([["PRA", 10, "8-4-0"], ["EIK", 9, "7-5-0"], ["PIS", 7, "5-7-0"], ["KLE", 6, "4-8-0"]]);
  });
  test("the attendance point goes to Pistis and is shown separately", () => {
    const rows = standings(season.games, season.seasons[1]);
    expect(rows.find(({ id }) => id === "PIS")).toMatchObject({ gamePoints: 7, attendancePoint: 1, points: 8 });
    expect(rows.map(({ id }) => id)).toEqual(["PRA", "EIK", "PIS", "KLE"]);
  });
  test("2025 counts only the games after the shuffle", () => {
    const original = read("legacy/public/data/schedule.json").map(({ winner: _, ...game }) => game);
    const games = original.map((game) => {
      const { team1, team2, date: _date, ...changes } = season.gameUpdates.find(({ date }) => game.date.startsWith(date));
      return { ...game, ...changes, team1: { ...game.team1, ...team1 }, team2: { ...game.team2, ...team2 } };
    });
    expect(table(standings(games, season.seasons[0]))).toEqual([["REF1", 4, "4-2-0"], ["GEN1", 2, "2-4-0"]]);

    // The records worked out from the scores match the ones typed in by hand.
    const records = recordsAfterGames(games);
    games.forEach((game) => [game.team1, game.team2].forEach(({ id, recordAtTime }) => {
      expect([game.date, id, records[game.id][id]]).toEqual([game.date, id, recordAtTime]);
    }));
  });
  test("ties, unplayed games and equal attendance", () => {
    const sides = { team1: { ids: ["A"], scores: ["1"] }, team2: { ids: ["B"], scores: ["1"] } };
    const games = [{ id: "1", sport: "Softball", ...sides }, { id: "2", sport: "Softball", team1: { ids: ["A"] }, team2: { ids: ["B"] } }];
    expect(table(standings(games, { teamIds: ["A", "B"] }))).toEqual([["A", 0, "0-0-1"], ["B", 0, "0-0-1"]]);
    expect(attendanceWinners({ A: 5, B: 5, C: 1 })).toEqual(["A", "B"]);
    expect(attendanceWinners({})).toEqual([]);
    expect(attendanceWinners(undefined)).toEqual([]);
  });
  test("scores beat a saved winner", () => {
    expect(winner({ ...game("Softball", ["1"], ["2"]), winner: 0 })).toBe(1);
    expect(winner({ ...game("Softball", [], []), winner: 0 })).toBe(0);
  });
  test("reads old and new games and players", () => {
    expect(sideTeams({ id: "GEN1" })).toEqual(["GEN1"]);
    expect(sideTeams({ ids: ["A", "B"] })).toEqual(["A", "B"]);
    expect(sideTeams({ id: "" })).toEqual([]);
    expect([gamePoints({}), gamePoints({ points: 0 }), gamePoints({ points: 2 })]).toEqual([1, 0, 2]);
    expect(playerTeam({ teamID: "GEN1" }, 2025)).toBe("GEN1");
    expect(playerTeam({ teamID: "GEN1", teams: { 2026: "PRA" } }, 2025)).toBeUndefined();
    expect([playerTeams({ teamID: "GEN1" }), playerTeams({ teamID: "GEN1", teams: { 2026: "PRA" } }), playerTeams({})]).toEqual([{ 2025: "GEN1" }, { 2026: "PRA" }, {}]);
  });
});

describe("what to show on the home page", () => {
  const next = { id: "n", year: "2026", date: "08/21 | 6:30 PM", sport: "Softball", team1: { ids: ["A"] }, team2: { ids: ["B"] } };
  const later = { ...next, id: "l", date: "08/28 | 6:30 PM" };
  const ids = (now) => upcomingGames([later, next], new Date(now)).map(({ id }) => id);

  test("a game stays next until three hours after it starts", () => {
    expect(ids("2026-08-20T12:00")).toEqual(["n", "l"]);
    expect(ids("2026-08-21T21:00")).toEqual(["n", "l"]);
    expect(ids("2026-08-21T22:00")).toEqual(["l"]);
    expect(upcomingGames([{ ...next, winner: 1 }], new Date("2026-08-20"))).toEqual([]);
  });
  test("a season is finished only when every counting game has a result", () => {
    expect(seasonFinished([])).toBe(false);
    expect(seasonFinished([{ ...next, winner: 0 }, later])).toBe(false);
    expect(seasonFinished([{ ...next, winner: 0 }, { ...later, points: 0 }])).toBe(true);
  });
  test("writes dates and times, and copes with odd ones", () => {
    expect([gameDay(next), gameDay(next, "long"), gameTime(next)]).toEqual(["Aug 21", "Friday, Aug 21", "6:30 PM"]);
    expect([gameDay({ date: "TBD" }), gameTime({ date: "TBD" })]).toEqual(["TBD", ""]);
  });
});

describe("places", () => {
  const season = { teamIds: ["A", "B", "C"] };
  const beat = (a, b) => ({ sport: "Softball", winner: 0, team1: { id: a }, team2: { id: b } });
  test("tied teams share a place", () => {
    const places = placedStandings([beat("A", "C"), beat("B", "C")], season).map(({ id, place }) => [id, place]);
    expect(places).toEqual([["A", 1], ["B", 1], ["C", 3]]);
  });
  test("nobody has a place before the first game", () => {
    expect(placedStandings([], season).map(({ place }) => place)).toEqual([null, null, null]);
  });
  test("reads as 1st, 2nd, 3rd, 4th", () => {
    expect([1, 2, 3, 4].map(formatPlace)).toEqual(["1st", "2nd", "3rd", "4th"]);
  });
});

test("captains only count in a season they had a team", () => {
  const player = { teams: { 2025: "GEN1", 2026: "" }, captain: { 2025: true, 2026: true } };
  expect([2025, 2026, 2027].map((year) => isCaptain(player, year))).toEqual([true, false, false]);
  expect(isCaptain({ teamID: "GEN1" }, 2025)).toBe(false);
});
