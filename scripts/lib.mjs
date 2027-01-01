// Shared by the scripts: sign in as the scorekeeper, and back up players.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth, signInWithEmailAndPassword } from "firebase/auth";
import { collection, connectFirestoreEmulator, getDocs, getFirestore } from "firebase/firestore";

export const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");

const askPassword = () => new Promise((resolve) => {
  const prompt = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  prompt.question("Scorekeeper password (hidden as you type): ", (answer) => {
    prompt.close();
    console.log();
    resolve(answer);
  });
  prompt._writeToOutput = () => {};
});

export const signIn = async () => {
  const block = read("src/firebaseConfig.js").match(/firebaseConfig = \{([\s\S]*?)\}/)[1];
  const config = Object.fromEntries([...block.matchAll(/(\w+):\s*"([^"]*)"/g)].map(([, key, value]) => [key, value]));
  const email = read("src/auth/scorekeeper.js").match(/SCOREKEEPER_EMAIL = "([^"]+)"/)[1];
  const app = initializeApp(config);
  const [auth, db] = [getAuth(app), getFirestore(app)];
  if (process.env.REACT_APP_EMULATOR === "true") {
    connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
    connectFirestoreEmulator(db, "127.0.0.1", 8080);
  }
  await signInWithEmailAndPassword(auth, email, await askPassword());
  return db;
};

/** Saves a copy of a collection, leaving out any passwords. */
export const backUp = async (db, name) => {
  const { docs } = await getDocs(collection(db, name));
  const rows = docs.map((entry) => {
    const { password, ...fields } = entry.data();
    return { ...fields, id: entry.id };
  });
  mkdirSync(new URL("backup/", root), { recursive: true });
  const file = `backup/${name}-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
  writeFileSync(new URL(file, root), JSON.stringify(rows, null, 2));
  console.log(`Saved ${rows.length} ${name} to ${file}`);
  return docs;
};

export const run = (main) => main().then(() => process.exit(0), (error) => {
  console.error("Stopped:", error.code ?? error.message);
  process.exit(1);
});
