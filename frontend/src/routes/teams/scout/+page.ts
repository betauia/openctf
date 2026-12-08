import * as api from "#library/api/api.js";
import { errorMessage } from "#library/utils.js";
import type { PageLoad } from "./$types";

export const load: PageLoad = async ({ parent, url }) => {
  const { teams, myTeam } = await parent();
  const teamId = url.searchParams.get("team") ?? teams.find((t) => t.id !== myTeam?.id)?.id;
  const selected = teams.find((t) => t.id === teamId) ?? null;

  const scouted = selected
    ? Promise.all([api.teamActivity(selected.id), api.compareTeam(selected.id)]).then(
        ([entries, comparison]) => ({ entries, comparison, error: null }),
        (e) => ({ entries: [], comparison: null, error: errorMessage(e, "Could not load this team") }),
      )
    : null;

  return { selected, scouted };
};
