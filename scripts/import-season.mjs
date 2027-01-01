// Adds a season's teams, games and players. Safe to run again after adding scores.
// Run: npm run import-season -- import/2026.json
// Add --dry-run to see what would be written without changing anything.
import { readFileSync } from "node:fs";
import { doc, writeBatch } from "firebase/firestore";
import { backUp, root, run, signIn } from "./lib.mjs";
import { planImport } from "./plan-import.mjs";

const args = process.argv.slice(2);
const path = args.find((arg) => !arg.startsWith("--"));

run(async () => {
  if (!path) throw new Error("Say which file to import, such as import/2026.json.");
  const data = JSON.parse(readFileSync(new URL(path, root), "utf8"));
  const db = await signIn();
  const rows = (docs) => docs.map((entry) => ({ ...entry.data(), id: entry.id }));
  const players = rows(await backUp(db, "players"));
  const schedule = rows(await backUp(db, "schedule"));
  await backUp(db, "teams");
  if (players.some((player) => "password" in player)) {
    throw new Error("Old passwords are still saved. Run npm run remove-passwords first.");
  }

  const writes = planImport(data, { players, schedule });
  const known = new Set([...players.map(({ id }) => `players/${id}`), ...schedule.map(({ id }) => `schedule/${id}`)]);
  for (const [name, id, fields] of writes) {
    const label = fields.playerName ?? fields.name ?? (name === "players" ? players.find((p) => p.id === id).playerName : id);
    console.log(`${known.has(`${name}/${id}`) ? "update" : "add   "} ${name}: ${label}`);
  }
  if (args.includes("--dry-run")) return console.log(`${writes.length} changes planned. Nothing was changed.`);

  const batch = writeBatch(db); // all or nothing
  writes.forEach(([name, id, fields]) => batch.set(doc(db, name, id), fields, { merge: true }));
  await batch.commit();
  return console.log(`Done: ${writes.length} changes saved.`);
});
