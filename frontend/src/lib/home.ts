import * as api from "./api";
import { optional, tolerated } from "./load";
import type { User } from "./types";

export async function loadHome(user: User | null) {
  const teams = tolerated(api.listTeams(), []);
  if (!user) return { teams: (await teams).value, myTeam: null, solvedCount: 0, challengeCount: 0 };

  const [teamList, myTeam, solves, challenges] = await Promise.all([
    teams,
    optional(api.myTeam()),
    tolerated(api.mySolves(), []),
    tolerated(api.listChallenges(), []),
  ]);
  return {
    teams: teamList.value,
    myTeam,
    solvedCount: solves.value.length,
    challengeCount: challenges.value.length,
  };
}
