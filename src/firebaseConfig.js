import { initializeApp } from "firebase/app";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";

const firebaseConfig = {
    apiKey: "AIzaSyBggpum1Yk8Wo1j9JngJlUzl8xD3MWgRvE",
    authDomain: "the-nexus-league.firebaseapp.com",
    projectId: "the-nexus-league",
    storageBucket: "the-nexus-league.firebasestorage.app",
    messagingSenderId: "421741514219",
    appId: "1:421741514219:web:d5e09950c4d87b88415dae",
    measurementId: "G-BM1DC0XDYV"
};

export const app = initializeApp(firebaseConfig);

const db = getFirestore(app);

// REACT_APP_EMULATOR=true uses a local copy of the database instead of the live one.
if (process.env.REACT_APP_EMULATOR === "true") connectFirestoreEmulator(db, "127.0.0.1", 8080);

export { db };
