import * as api from "#library/api/api.js";
import { optional, tolerated } from "#library/api/load.js";
import type { User } from "#library/types.js";

export async function loadHome(user: User | null) {
  const teams = tolerated(api.listTeams(), []);
  if (!user) return { teams: (await teams).value, myTeam: null, solvedCount: 0, challengeCount: 0 };

  const [teamList, myTeam, stats] = await Promise.all([
    teams,
    optional(api.myTeam()),
    tolerated(api.stats(), { solved: 0, total: 0 }),
  ]);
  return { teams: teamList.value, myTeam, solvedCount: stats.value.solved, challengeCount: stats.value.total };
}
