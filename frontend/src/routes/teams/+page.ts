import * as api from "#library/api/api.js";
import { optional, requireUser, tolerated } from "#library/api/load.js";
import type { PageLoad } from "./$types";

export const load: PageLoad = async (event) => {
  const { user, settings } = await requireUser(event);

  const memberId = event.url.searchParams.get("member");
  const myTeamData = optional(api.myTeam()).then((myTeam) =>
    Promise.all([
      myTeam,
      myTeam ? tolerated(api.teamProgress(myTeam.id), null) : { value: null, error: null },
      myTeam ? tolerated(api.teamActivity(myTeam.id), []) : { value: [], error: null },
    ] as const),
  );

  const [[myTeam, progress, activity], member, teams, players] = await Promise.all([
    myTeamData,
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
