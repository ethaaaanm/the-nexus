import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebaseConfig";

/** Everything in one list from the database, or an empty list if it can't be read. */
export const load = async (name) => {
  try {
    const snapshot = await getDocs(collection(db, name));
    return snapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id }));
  } catch (error) {
    console.error(`Error fetching ${name}:`, error);
    return [];
  }
};
