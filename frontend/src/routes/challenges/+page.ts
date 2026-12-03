import * as api from "#library/api/api.js";
import { challengeQuery, readFilter } from "#library/challenges/filters.js";
import { optional, requireUser, required } from "#library/api/load.js";
import type { PageLoad } from "./$types";

export const load: PageLoad = async (event) => {
  const { user, settings } = await requireUser(event);

  const rowsQuery = challengeQuery(readFilter(event.url.searchParams));
  const all = required(api.listChallenges());
  const [challenges, rows, solvedIds, myTeam] = await Promise.all([
    all,
    rowsQuery ? required(api.listChallenges(rowsQuery)) : all,
    required(api.mySolves()),
    optional(api.myTeam()),
  ]);

  return { user, challenges, rows, rowsQuery, solvedIds, myTeam, settings };
};
