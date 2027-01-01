import { useEffect, useState } from "react";
import { connectAuthEmulator, getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { app } from "../firebaseConfig";

// One shared account. Firebase checks the password, and firestore.rules decides
// what the account may do, so nothing secret lives in this code.
export const SCOREKEEPER_EMAIL = "scorekeeper@thenexusleague.ca";

const auth = getAuth(app);
if (process.env.REACT_APP_EMULATOR === "true") {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
}

export const logIn = (password) => signInWithEmailAndPassword(auth, SCOREKEEPER_EMAIL, password);
export const logOut = () => signOut(auth);

/** undefined while checking, then true or false. */
export const useIsScorekeeper = () => {
  const [signedIn, setSignedIn] = useState(undefined);
  useEffect(() => onAuthStateChanged(auth, (user) => setSignedIn(Boolean(user))), []);
  return signedIn;
};
