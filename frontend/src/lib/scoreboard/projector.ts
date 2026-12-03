import type { SolveEvent } from "#library/types.js";

const RECENT_SOLVES = 12;
const LAYOUT_KEY = "openctf-tv-layout";
const SOLVES_KEY = "openctf-tv-solves";

export const CARDS = {
  leaderboard: "Leaderboard",
  solves: "Recent solves",
  chart: "Score chart",
  podium: "Top players",
};
export type CardId = keyof typeof CARDS;

export const GRID = 12;

export type Rect = { x: number; y: number; w: number; h: number };
export type Layout = { [id in CardId]?: Rect };

export const CARD_MIN_REM: Record<CardId, { w: number; h: number }> = {
  leaderboard: { w: 22, h: 15 },
  solves: { w: 20, h: 9 },
  chart: { w: 24, h: 16 },
  podium: { w: 18, h: 19 },
};

export const DEFAULT_LAYOUT: Record<CardId, Rect> = {
  leaderboard: { x: 0, y: 0, w: 7, h: 7 },
  solves: { x: 0, y: 7, w: 7, h: 5 },
  chart: { x: 7, y: 0, w: 5, h: 6 },
  podium: { x: 7, y: 6, w: 5, h: 6 },
};

const overlaps = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

export function fits(rect: Rect, others: Rect[]) {
  const inside = rect.x >= 0 && rect.y >= 0 && rect.w >= 1 && rect.h >= 1;
  const bounded = rect.x + rect.w <= GRID && rect.y + rect.h <= GRID;
  return inside && bounded && others.every((other) => !overlaps(rect, other));
}

export function freeSpot(size: { w: number; h: number }, others: Rect[]): Rect | null {
  for (let y = 0; y + size.h <= GRID; y++) {
    for (let x = 0; x + size.w <= GRID; x++) {
      if (fits({ x, y, ...size }, others)) return { x, y, ...size };
    }
  }
  return null;
}

export const rectsExcept = (layout: Layout, id?: CardId) =>
  (Object.keys(layout) as CardId[]).filter((key) => key !== id).map((key) => layout[key]!);

export function isSolve(value: unknown): value is SolveEvent {
  const solve = value as Partial<SolveEvent> | null;
  return (
    typeof solve?.points === "number" &&
    [solve.user_id, solve.challenge_id, solve.challenge, solve.username, solve.category].every(
      (field) => typeof field === "string",
    )
  );
}

export function latestUnique(solves: SolveEvent[]) {
  return solves
    .filter(
      (solve, index) =>
        solves.findIndex((other) => other.user_id === solve.user_id && other.challenge_id === solve.challenge_id) ===
        index,
    )
    .slice(0, RECENT_SOLVES);
}

export function loadLayout(): Layout {
  const stored = loadStored(LAYOUT_KEY) as { cards?: Record<string, Rect> } | null;
  if (typeof stored?.cards !== "object" || stored.cards === null) return structuredClone(DEFAULT_LAYOUT);
  const layout: Layout = {};
  for (const id of Object.keys(CARDS) as CardId[]) {
    const rect = stored.cards[id];
    const valid = rect && [rect.x, rect.y, rect.w, rect.h].every(Number.isInteger);
    if (valid && fits(rect, rectsExcept(layout))) layout[id] = { x: rect.x, y: rect.y, w: rect.w, h: rect.h };
  }
  return layout;
}

export function loadSolves() {
  const stored = loadStored(SOLVES_KEY);
  return Array.isArray(stored) ? latestUnique(stored.filter(isSolve)) : [];
}

export function saveLayout(layout: Layout) {
  store(LAYOUT_KEY, { cards: layout });
}

export function saveSolves(solves: SolveEvent[]) {
  store(SOLVES_KEY, solves);
}

function loadStored(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}

function store(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}
