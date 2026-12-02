import * as api from "#library/api.js";
import { optional, requireUser, tolerated } from "#library/load.js";
import type { PageLoad } from "./$types";

export const load: PageLoad = async (event) => {
  const { user, settings } = await requireUser(event);

  const memberId = event.url.searchParams.get("member");
  const myTeam = await optional(api.myTeam());

  const [progress, activity, member, teams, players] = await Promise.all([
    myTeam ? tolerated(api.teamProgress(myTeam.id), null) : { value: null, error: null },
    myTeam ? tolerated(api.teamActivity(myTeam.id), []) : { value: [], error: null },
    memberId ? tolerated(api.memberDetail(memberId), null) : { value: null, error: null },
    tolerated(api.listTeams(), []),
    tolerated(api.listPlayers(), []),
  ]);

  return {
    user,
    myTeam,
    maxTeamSize: settings?.max_team_size ?? null,
    progress: progress.value,
    activity,
    member,
    teams: teams.value,
    players: players.value,
  };
};
