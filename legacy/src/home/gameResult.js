// `winner` (0 or 1) is for games where only the result was kept.
// Index (0 or 1) of the team that lost the game, -1 for a tie, null if it has no scores.
export const getLosingTeam = (sport, [team1, team2], winner) => {
  const scores1 = (team1.scores || []).map(Number);
  const scores2 = (team2.scores || []).map(Number);
  if (scores1.length === 0 || scores2.length === 0) return winner === undefined ? null : 1 - winner;

  let result1;
  let result2;
  if (sport === "Volleyball") {
    // Most sets won
    result1 = scores1.filter((score, set) => score > scores2[set]).length;
    result2 = scores2.filter((score, set) => score > scores1[set]).length;
  } else {
    // Highest total
    const total = (scores) => scores.reduce((sum, score) => sum + score, 0);
    result1 = total(scores1);
    result2 = total(scores2);
  }

  if (result1 === result2) return -1;
  return result1 < result2 ? 0 : 1;
};
