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

export type ChallengeQuery = ChallengeFilter & { q?: string; sort?: string; desc?: boolean };

export function challengeQuery(query: ChallengeQuery = {}) {
  const { cat, author, diff, status, min, max, fresh, remote, files, q, sort, desc } = query;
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
  if (q?.trim()) params.set("q", q.trim());
  if (sort && sort !== "n") params.set("sort", sort);
  if (desc) params.set("desc", "1");
  const text = params.toString();
  return text ? `?${text}` : "";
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
