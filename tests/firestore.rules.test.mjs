// Run with: npm run test:rules (uses a local emulator, never the live database)
import { readFileSync } from "node:fs";
import { after, before, beforeEach, test } from "node:test";
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { collection, deleteDoc, deleteField, doc, getDoc, getDocs, setDoc, updateDoc } from "firebase/firestore";

const UID = "scorekeeper-uid";
const PUBLIC = ["teams", "seasons", "schedule", "announcements"];
let env;

before(async () => {
  const rules = readFileSync(new URL("../firestore.rules", import.meta.url), "utf8")
    .replace(/request\.auth\.uid == '[^']*'/, `request.auth.uid == '${UID}'`);
  env = await initializeTestEnvironment({ projectId: "demo-nexus", firestore: { rules } });
});
after(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    for (const name of [...PUBLIC, "messages"]) await setDoc(doc(db, name, "a"), { name: "A" });
    await setDoc(doc(db, "players", "old"), { playerName: "Old", password: "secret" });
  });
});

const visitor = () => env.unauthenticatedContext().firestore();
const stranger = () => env.authenticatedContext("someone-else").firestore();
const keeper = () => env.authenticatedContext(UID).firestore();

for (const name of PUBLIC) {
  test(`${name}: anyone can read, only the scorekeeper can write`, async () => {
    await assertSucceeds(getDocs(collection(visitor(), name)));
    for (const db of [visitor(), stranger()]) {
      await assertFails(setDoc(doc(db, name, "b"), { name: "B" }));
      await assertFails(updateDoc(doc(db, name, "a"), { name: "B" }));
      await assertFails(deleteDoc(doc(db, name, "a")));
    }
    await assertSucceeds(setDoc(doc(keeper(), name, "b"), { name: "B" }));
    await assertSucceeds(updateDoc(doc(keeper(), name, "a"), { name: "B" }));
    await assertSucceeds(deleteDoc(doc(keeper(), name, "a")));
  });
}

test("players: anyone can read, only the scorekeeper can write", async () => {
  for (const db of [visitor(), stranger()]) {
    await assertFails(setDoc(doc(db, "players", "new"), { playerName: "New" }));
    await assertFails(deleteDoc(doc(db, "players", "old")));
  }
  await assertSucceeds(getDocs(collection(visitor(), "players")));
  await assertSucceeds(setDoc(doc(keeper(), "players", "new"), { playerName: "New" }));
});

test("players: nobody can save a password, but the old ones can be removed", async () => {
  await assertFails(setDoc(doc(keeper(), "players", "new"), { playerName: "New", password: "x" }));
  await assertFails(updateDoc(doc(keeper(), "players", "old"), { playerName: "Still has one" }));
  await assertSucceeds(updateDoc(doc(keeper(), "players", "old"), { password: deleteField() }));
});

test("anything else is blocked, even for the scorekeeper", async () => {
  await assertFails(getDoc(doc(visitor(), "messages", "a")));
  await assertFails(getDoc(doc(keeper(), "messages", "a")));
});
