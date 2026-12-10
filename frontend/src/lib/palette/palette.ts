import * as api from "#library/api/api.js";
import { challengeQuery, challengesHref } from "#library/challenges/filters.js";
import { describeFilter, fuzzyMatch, parseFilter } from "#library/challenges/search.js";
import type { Match } from "#library/challenges/search.js";
import type { Challenge, Team } from "#library/types.js";
import { SvelteMap } from "svelte/reactivity";
import { formatLabel } from "#library/utils.js";

export type PaletteItem = {
  label: string;
  href?: string;
  run?: () => Promise<unknown>;
  items?: PaletteItem[];
  prompt?: { placeholder: string; initial: string; action: string; run: (value: string) => Promise<unknown> };
  back?: boolean;
  danger?: boolean;
  category?: string;
  points?: number;
  rank?: number;
  solved?: boolean;
  count?: number;
  tags?: string[];
};

export type PaletteResult = PaletteItem & Match & { index: number };
type PaletteSource = { name: string; items: PaletteItem[]; always?: boolean };
export type PaletteMenu = { title: string; items: PaletteItem[]; prompt?: PaletteItem["prompt"] };

type SourceInput = {
  menu: PaletteMenu | undefined;
  query: string;
  challenges: Challenge[];
  teams: Team[];
  solvedIds: Set<string>;
  isAdmin: boolean;
};

const PAGES: PaletteItem[] = [
  { label: "Challenges", href: "/challenges" },
  { label: "Teams", href: "/teams" },
  { label: "Scoreboard", href: "/scoreboard" },
  { label: "Projector view", href: "/scoreboard?tv" },
  { label: "Rules", href: "/rules" },
  { label: "Account", href: "/account" },
];

const ADMIN_PAGES: PaletteItem[] = [
  { label: "Config", href: "/admin/config" },
  { label: "Teams admin", href: "/admin/teams" },
  { label: "Challenges admin", href: "/admin/challenges" },
  { label: "Status", href: "/admin/status" },
];

const UNMATCHED: Match = { score: Infinity, hits: new Set() };

export function groupResults(sources: PaletteSource[], query: string) {
  const search = query.trim().toLowerCase();
  let index = 0;
  return sources
    .map(({ name, items, always }) => {
      const wholeGroup = search.length >= 2 && name.toLowerCase().startsWith(search);
      const results: PaletteResult[] = items
        .flatMap((item) => {
          const match = always ? UNMATCHED : (fuzzyMatch(item.label, query) ?? (wholeGroup ? UNMATCHED : null));
          return match ? [{ ...item, ...match }] : [];
        })
        .sort((a, b) => a.score - b.score)
        .map((result) => ({ ...result, index: index++ }));
      return { name, results };
    })
    .filter((group) => group.results.length > 0);
}

export function paletteSources({ menu, query, challenges, teams, solvedIds, isAdmin }: SourceInput): PaletteSource[] {
  if (menu?.prompt) return [{ name: menu.title, items: promptItems(menu.prompt, query), always: true }];
  if (menu) return [{ name: menu.title, items: menu.items }];
  return [
    { name: "Filter", items: filterSuggestion(query, challenges), always: true },
    { name: "Pages", items: PAGES },
    { name: "Challenges", items: challenges.map((c) => challengeItem(c, solvedIds.has(c.id))) },
    { name: "Teams", items: teams.map((team) => teamItem(team, isAdmin)) },
    { name: "Admin", items: isAdmin ? ADMIN_PAGES : [] },
  ];
}

const counts = new SvelteMap<string, number>();
const requested = new Set<string>();
let countTimer: ReturnType<typeof setTimeout>;

function countFor(query: string) {
  const known = counts.get(query);
  if (known === undefined && !requested.has(query)) {
    clearTimeout(countTimer);
    countTimer = setTimeout(() => {
      requested.add(query);
      api
        .listChallenges(query)
        .then((list) => counts.set(query, list.length))
        .catch(() => requested.delete(query));
    }, 200);
  }
  return known;
}

function filterSuggestion(query: string, challenges: Challenge[]): PaletteItem[] {
  const categories = [...new Set(challenges.map((c) => c.category))];
  const authors = [...new Set(challenges.flatMap((c) => (c.author ? [c.author] : [])))];
  const filter = parseFilter(query, categories, authors);
  if (!filter) return [];
  const count = countFor(challengeQuery(filter));
  return [{ label: `Show ${describeFilter(filter)}`, href: challengesHref(filter), count }];
}

function challengeItem(challenge: Challenge, solved: boolean): PaletteItem {
  return {
    label: challenge.title,
    category: challenge.category,
    points: challenge.points,
    href: challengesHref({ open: challenge.id }),
    solved,
    items: challengeActions(challenge),
  };
}

function teamItem(team: Team, isAdmin: boolean): PaletteItem {
  return {
    label: team.name,
    rank: team.rank,
    points: team.score,
    href: `/teams/scout?team=${team.id}`,
    items: isAdmin ? adminTeamActions(team) : undefined,
    tags: [team.banned && "banned", team.hidden && "hidden"].filter((tag) => tag !== false),
  };
}

function promptItems(prompt: NonNullable<PaletteItem["prompt"]>, query: string): PaletteItem[] {
  const value = query.trim();
  return value ? [{ label: `${prompt.action} "${value}"`, run: () => prompt.run(value) }] : [];
}

function challengeActions(challenge: Challenge): PaletteItem[] {
  const difficulty = challenge.difficulty.toLowerCase();
  return [
    { label: "Open challenge", href: challengesHref({ open: challenge.id }) },
    { label: "Show solves", href: challengesHref({ open: challenge.id, tab: "solves" }) },
    { label: `All ${formatLabel(challenge.category)} challenges`, href: challengesHref({ cat: challenge.category }) },
    { label: `All ${formatLabel(difficulty)} challenges`, href: challengesHref({ diff: [difficulty] }) },
  ];
}

function adminTeamActions(team: Team): PaletteItem[] {
  return [
    { label: "Scout team", href: `/teams/scout?team=${team.id}` },
    {
      label: "Rename team",
      prompt: {
        placeholder: `New name for ${team.name}`,
        initial: team.name,
        action: "Rename to",
        run: (name) => api.updateAdminTeam(team.id, { name }),
      },
    },
    {
      label: team.banned ? "Unban team" : "Ban team",
      danger: !team.banned,
      run: () => api.updateAdminTeam(team.id, { banned: !team.banned }),
    },
    {
      label: team.hidden ? "Show team" : "Hide team",
      run: () => api.updateAdminTeam(team.id, { hidden: !team.hidden }),
    },
    {
      label: "Delete team",
      danger: true,
      items: [
        { label: `Delete ${team.name} permanently`, danger: true, run: () => api.deleteAdminTeam(team.id) },
        { label: "Cancel", back: true },
      ],
    },
  ];
}
