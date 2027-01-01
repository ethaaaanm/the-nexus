// Backs up the players without their passwords, then deletes the old passwords.
// Run: npm run remove-passwords
// Add "-- --dry-run" to make the backup without changing anything.
import { collection, deleteField, getDocs, updateDoc } from "firebase/firestore";
import { backUp, run, signIn } from "./lib.mjs";

const hasPassword = (entry) => "password" in entry.data();

run(async () => {
  const db = await signIn();
  const withPassword = (await backUp(db, "players")).filter(hasPassword);
  if (process.argv.includes("--dry-run")) {
    console.log(`${withPassword.length} players still have a password. Nothing was changed.`);
    return;
  }
  for (const entry of withPassword) await updateDoc(entry.ref, { password: deleteField() });
  const left = (await getDocs(collection(db, "players"))).docs.filter(hasPassword).length;
  if (left) throw new Error(`${left} players still have a password. Run this again.`);
  console.log(`Deleted ${withPassword.length} passwords. None are left.`);
});
