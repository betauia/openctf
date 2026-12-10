import * as api from "#library/api/api.js";
import { optional, required, requireUser, tolerated } from "#library/api/load.js";
import type { LayoutLoad } from "./$types";

export const load: LayoutLoad = async (event) => {
  await requireUser(event);
  const [teams, myTeam, players] = await Promise.all([
    required(api.listTeams()),
    optional(api.myTeam()),
    tolerated(api.listPlayers(), []),
  ]);
  return { teams, myTeam, players: players.value };
};
