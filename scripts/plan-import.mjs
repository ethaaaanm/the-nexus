// Works out what an import will write. Kept apart from the database so it can be tested.

const simple = (name) => name.trim().toLowerCase().replace(/\s+/g, " ");

/**
 * data: the import file. existing: { players, schedule } already in the database.
 * Returns writes as [collection, id, fields], all merged into what's there.
 */
export const planImport = (data, existing) => {
  const writes = [];
  data.teams.forEach(({ id, ...team }) => writes.push(["teams", id, team]));
  data.seasons.forEach((season) => writes.push(["seasons", String(season.year), season]));
  data.games.forEach(({ id, ...game }) => writes.push(["schedule", id, game]));

  data.gameUpdates.forEach(({ year, date, ...changes }) => {
    const matches = existing.schedule.filter((game) => String(game.year) === String(year) && game.date.startsWith(date));
    if (matches.length !== 1) throw new Error(`Expected one game on ${date}/${year}, found ${matches.length}.`);
    writes.push(["schedule", matches[0].id, changes]);
  });

  data.players.forEach(({ name, teamId, year }) => {
    const matches = existing.players.filter((player) => simple(player.playerName ?? "") === simple(name));
    if (matches.length > 1) throw new Error(`There are ${matches.length} players with the same name. Rename one first: ${name}`);
    const [player] = matches;
    if (player) {
      // Until now a player had one team, which was their 2025 team.
      const teams = player.teams ?? (player.teamID ? { 2025: player.teamID } : {});
      writes.push(["players", player.id, { teams: { ...teams, [year]: teamId } }]);
    } else {
      const id = `player_${simple(name).replace(/[^a-z0-9]+/g, "_")}`;
      writes.push(["players", id, { playerID: id, playerName: name, teamID: teamId, teams: { [year]: teamId } }]);
    }
  });
  return writes;
};
