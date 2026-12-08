import * as api from "#library/api/api.js";
import { optional, requireUser, required, tolerated } from "#library/api/load.js";
import type { PageLoad } from "./$types";

const LEADER_COLOR = "--accent-color";
const SERIES_COLORS = [
  "--cat-misc",
  "--cat-rev",
  "--cat-crypto",
  "--cat-beginner",
  "--cat-osint",
  "--cat-hardware",
  "--cat-forensics",
  "--cat-stego",
];

export const load: PageLoad = async (event) => {
  const { user, settings } = await requireUser(event);

  const [teams, myTeam, scoreboard, players, solves] = await Promise.all([
    required(api.listTeams()),
    optional(api.myTeam()),
    required(api.scoreboard()),
    tolerated(api.listPlayers(), []),
    tolerated(api.recentSolves(), []),
  ]);

  const series = scoreboard.map((team, index) => ({
    id: team.team_id,
    name: team.team_name,
    color: `var(${index === 0 ? LEADER_COLOR : SERIES_COLORS[(index - 1) % SERIES_COLORS.length]})`,
    points: team.points.map((p) => [Date.parse(p.at), p.score] as [number, number]),
  }));

  const start = settings?.ctf_start ? Date.parse(settings.ctf_start) : null;
  const now = Date.now();
  const end = settings?.ctf_end ? Math.min(now, Date.parse(settings.ctf_end)) : now;

  return { user, teams, myTeam, players: players.value, solves: solves.value, series, start, end };
};
