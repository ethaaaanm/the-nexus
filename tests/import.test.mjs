import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { planImport } from "../scripts/plan-import.mjs";

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const season = { ...read("./season-2026.json"), teams: [{ id: "PRA", name: "Praxis", abbrev: "PRA" }], players: [] };
const schedule = read("../legacy/public/data/schedule.json");
const plan = (players, existing = []) => planImport({ ...season, players }, { players: existing, schedule });
const playerWrites = (writes) => writes.filter(([name]) => name === "players");

test("adds 2026 with its pre-season and updates all twelve 2025 games, without creating duplicates", () => {
  const writes = plan([]);
  const games = writes.filter(([name]) => name === "schedule").map(([, id]) => id);
  assert.equal(games.length, 28);
  assert.equal(new Set(games).size, 28);
  assert.equal(games.filter((id) => schedule.some((game) => game.id === id)).length, 12);
});
test("keeps a returning player's stats and 2025 team", () => {
  const [[, id, fields]] = playerWrites(plan([{ name: "sam  Lee", teamId: "PRA", year: 2026 }], [{ id: "p1", playerName: "Sam Lee ", teamID: "GEN1", Stats: { a: 1 } }]));
  assert.equal(id, "p1");
  assert.deepEqual(fields, { teams: { 2025: "GEN1", 2026: "PRA" } });
});
test("adds a new player with only a 2026 team, and running it again changes nothing", () => {
  const player = { name: "New Person", teamId: "PRA", year: 2026 };
  const [[, id, fields]] = playerWrites(plan([player]));
  assert.deepEqual(fields.teams, { 2026: "PRA" });
  assert.deepEqual(playerWrites(plan([player], [{ ...fields, id }])), [["players", id, { teams: { 2026: "PRA" } }]]);
});
test("stops instead of guessing between two players with one name", () => {
  const twins = ["a", "b"].map((id) => ({ id, playerName: "Sam Lee" }));
  assert.throws(() => plan([{ name: "Sam Lee", teamId: "PRA", year: 2026 }], twins), /same name/);
});
test("2026 results agree with the winners the league recorded", () => {
  const sum = (scores) => scores.reduce((total, score) => total + Number(score), 0);
  for (const { id, sport, team1, team2 } of season.games.filter(({ points }) => points > 0)) {
    assert.equal(team1.scores.length, team2.scores.length, id);
    if (!team1.scores.length) continue;
    const setsWon = team1.scores.filter((score, set) => Number(score) > Number(team2.scores[set])).length;
    // The winners are always listed first.
    assert.ok(sport === "Volleyball" ? setsWon > team1.scores.length / 2 : sum(team1.scores) > sum(team2.scores), id);
  }
});
