import * as api from "#library/api/api.js";
import { optional, requireUser, required } from "#library/api/load.js";
import type { PageLoad } from "./$types";

export const load: PageLoad = async (event) => {
  const { user, settings } = await requireUser(event);

  const [challenges, solvedIds, myTeam] = await Promise.all([
    required(api.listChallenges()),
    required(api.mySolves()),
    optional(api.myTeam()),
  ]);

  return { user, challenges, solvedIds, myTeam, settings };
};
