import { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebaseConfig";
import { FALLBACK_SEASON } from "./league";

/** The seasons, newest first, and the one being viewed (null while loading). */
export const useSeasons = () => {
  const [seasons, setSeasons] = useState([]);
  const [picked, setPicked] = useState(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      let list = [];
      try {
        const snapshot = await getDocs(collection(db, "seasons"));
        list = snapshot.docs.map((doc) => ({ ...doc.data(), year: Number(doc.id) }));
      } catch (error) {
        console.error("Error fetching seasons:", error);
      }
      if (active) setSeasons((list.length ? list : [FALLBACK_SEASON]).sort((a, b) => b.year - a.year));
    };
    load();
    return () => { active = false; };
  }, []);

  const season = seasons.find(({ year }) => year === picked)
    ?? seasons.find(({ current }) => current)
    ?? seasons[0]
    ?? null;
  return { seasons, season, picked, pickSeason: setPicked };
};
