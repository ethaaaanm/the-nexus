import { gameDate, gamesInSeason, hasPlayed, parseScores, parseStat, rankScore, seasonAverages, shortStat, sortGames, winner } from "./league";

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
    expect(parseScores("19, 25,,15, ")).toEqual(["19", "25", "15"]);
  });
});
