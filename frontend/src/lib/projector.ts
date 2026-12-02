import type { SolveEvent } from "./types.js";

const RECENT_SOLVES = 12;
const LAYOUT_KEY = "openctf-tv-layout";
const SOLVES_KEY = "openctf-tv-solves";

export const DEFAULT_LAYOUT = { leftShare: 0.6, chartHeight: 320 };
export const LEFT_SHARE_RANGE = [0.35, 0.75] as const;
export const CHART_HEIGHT_RANGE = [180, 700] as const;

export function clamp(value: unknown, [min, max]: readonly [number, number], fallback: number) {
  return typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}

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

export function loadLayout() {
  const stored = loadStored(LAYOUT_KEY) as Partial<typeof DEFAULT_LAYOUT> | null;
  return {
    leftShare: clamp(stored?.leftShare, LEFT_SHARE_RANGE, DEFAULT_LAYOUT.leftShare),
    chartHeight: clamp(stored?.chartHeight, CHART_HEIGHT_RANGE, DEFAULT_LAYOUT.chartHeight),
  };
}

export function loadSolves() {
  const stored = loadStored(SOLVES_KEY);
  return Array.isArray(stored) ? latestUnique(stored.filter(isSolve)) : [];
}

export function saveLayout(layout: typeof DEFAULT_LAYOUT) {
  store(LAYOUT_KEY, layout);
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
