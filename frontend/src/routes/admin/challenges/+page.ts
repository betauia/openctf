import * as api from "#library/api/api.js";
import { required, tolerated } from "#library/api/load.js";
import type { PageLoad } from "./$types";

export const load: PageLoad = async () => {
  const [challenges, solves] = await Promise.all([required(api.adminChallenges()), tolerated(api.mySolves(), [])]);
  return { challenges, solvedIds: solves.value };
};
