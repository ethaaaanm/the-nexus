// Saves a backup of the players without their passwords, then deletes the old
// passwords from the database. Run: npm run remove-passwords
// Add "-- --dry-run" to make the backup without changing anything.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";
import { collection, deleteField, getDocs, getFirestore, updateDoc } from "firebase/firestore";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const pick = (source, pattern) => source.match(pattern)[1];
const config = Object.fromEntries(
  [...pick(read("src/firebaseConfig.js"), /firebaseConfig = \{([\s\S]*?)\}/).matchAll(/(\w+):\s*"([^"]*)"/g)]
    .map(([, key, value]) => [key, value]),
);
const email = pick(read("src/auth/scorekeeper.js"), /SCOREKEEPER_EMAIL = "([^"]+)"/);

const askPassword = () => new Promise((resolve) => {
  const prompt = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  prompt.question("Scorekeeper password (hidden as you type): ", (answer) => {
    prompt.close();
    console.log();
    resolve(answer);
  });
  prompt._writeToOutput = () => {};
});

const main = async () => {
  const dryRun = process.argv.includes("--dry-run");
  const app = initializeApp(config);
  await signInWithEmailAndPassword(getAuth(app), email, await askPassword());

  const players = collection(getFirestore(app), "players");
  const { docs } = await getDocs(players);
  const backup = docs.map((entry) => {
    const { password, ...player } = entry.data();
    return { ...player, id: entry.id };
  });
  mkdirSync(new URL("backup/", root), { recursive: true });
  const file = `backup/players-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
  writeFileSync(new URL(file, root), JSON.stringify(backup, null, 2));
  console.log(`Saved ${backup.length} players, without passwords, to ${file}`);

  const withPassword = docs.filter((entry) => "password" in entry.data());
  if (dryRun) return console.log(`${withPassword.length} players still have a password. Nothing was changed.`);

  for (const entry of withPassword) await updateDoc(entry.ref, { password: deleteField() });
  const left = (await getDocs(players)).docs.filter((entry) => "password" in entry.data()).length;
  if (left) throw new Error(`${left} players still have a password. Run this again.`);
  console.log(`Deleted ${withPassword.length} passwords. None are left.`);
};

main().then(() => process.exit(0), (error) => {
  console.error("Stopped:", error.code ?? error.message);
  process.exit(1);
});
