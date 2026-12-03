import type { Challenge } from "#library/types.js";

export const DIFFICULTIES = ["easy", "medium", "hard", "insane"];

export type ChallengeFilter = {
  cat?: string | null;
  author?: string | null;
  diff?: string[];
  status?: string | null;
  min?: number | null;
  max?: number | null;
  fresh?: boolean;
  remote?: boolean;
  files?: boolean;
};

type QueryParams = { get(key: string): string | null; has(key: string): boolean };

function readNumber(params: QueryParams, key: string) {
  const value = params.get(key);
  if (!value) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

export function readFilter(params: QueryParams): ChallengeFilter {
  return {
    cat: params.get("cat"),
    author: params.get("author"),
    diff: params.get("diff")?.split(",").filter(Boolean) ?? [],
    status: params.get("status"),
    min: readNumber(params, "min"),
    max: readNumber(params, "max"),
    fresh: params.has("fresh"),
    remote: params.has("remote"),
    files: params.has("files"),
  };
}

export function challengesHref(filter: ChallengeFilter & { open?: string | null; tab?: "solves" } = {}) {
  const { cat, author, diff, status, min, max, fresh, remote, files, open, tab } = filter;
  const params = new URLSearchParams();
  if (cat && cat !== "all") params.set("cat", cat);
  if (author) params.set("author", author);
  if (diff?.length) params.set("diff", diff.join(","));
  if (status) params.set("status", status);
  if (min != null) params.set("min", String(min));
  if (max != null) params.set("max", String(max));
  if (fresh) params.set("fresh", "1");
  if (remote) params.set("remote", "1");
  if (files) params.set("files", "1");
  if (open) params.set("open", open);
  if (tab) params.set("tab", tab);
  const query = params.toString();
  return query ? `/challenges?${query}` : "/challenges";
}

export function matchesFilter(challenge: Challenge, filter: ChallengeFilter, isSolved: boolean) {
  const { cat, author, diff, status, min, max, fresh, remote, files } = filter;
  if (cat && cat !== "all" && challenge.category !== cat) return false;
  if (author && challenge.author !== author) return false;
  if (diff?.length && !diff.includes(challenge.difficulty.toLowerCase())) return false;
  if (status === "solved" && !isSolved) return false;
  if (status === "unsolved" && isSolved) return false;
  if (min != null && challenge.points < min) return false;
  if (max != null && challenge.points > max) return false;
  if (fresh && challenge.solves !== 0) return false;
  if (remote && !challenge.connection_info && !challenge.docker_image) return false;
  if (files && !challenge.files?.length) return false;
  return true;
}
