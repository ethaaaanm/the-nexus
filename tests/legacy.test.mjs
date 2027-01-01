// The frozen 2025 site must stay view-only and never carry secrets.
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";

const root = new URL("../", import.meta.url);
const textFiles = ["legacy/src", "legacy/public", "public/legacy"].flatMap((dir) =>
  readdirSync(new URL(dir, root), { recursive: true })
    .filter((file) => /\.(js|json|html|map)$/.test(file))
    .map((file) => `${dir}/${file}`));

test("has no database connection or old admin password", () => {
  assert.ok(textFiles.length > 10);
  for (const file of textFiles) {
    assert.doesNotMatch(readFileSync(new URL(file, root), "utf8"), /firebase|firestore|apiKey|Corinthians12/i, file);
  }
});
test("player data has no passwords", () => {
  for (const dir of ["legacy/public/data", "public/legacy/data"]) {
    const players = JSON.parse(readFileSync(new URL(`${dir}/players.json`, root), "utf8"));
    assert.ok(players.every((player) => !("password" in player)));
  }
});
test("links straight to each page work on static hosting", () => {
  for (const page of ["", "stats/", "about/"]) assert.ok(existsSync(new URL(`public/legacy/${page}index.html`, root)));
});
