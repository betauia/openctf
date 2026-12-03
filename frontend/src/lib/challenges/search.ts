import { DIFFICULTIES } from "#library/challenges/filters.js";
import type { ChallengeFilter } from "#library/challenges/filters.js";
import { formatLabel } from "#library/utils.js";

export type Match = { score: number; hits: Set<number> };

export function fuzzyMatch(text: string, query: string): Match | null {
  const haystack = text.toLowerCase();
  const needle = query.toLowerCase().replace(/\s+/g, "");
  if (!needle) return { score: 0, hits: new Set() };

  const start = haystack.indexOf(needle);
  if (start !== -1) {
    const hits = new Set(Array.from({ length: needle.length }, (_, i) => start + i));
    return { score: start, hits };
  }

  const hits = new Set<number>();
  let from = 0;
  for (const char of needle) {
    const index = haystack.indexOf(char, from);
    if (index === -1) return null;
    hits.add(index);
    from = index + 1;
  }
  return { score: 1000 + from, hits };
}

export function highlight(text: string, hits: Set<number>) {
  const parts: { text: string; hit: boolean }[] = [];
  for (let i = 0; i < text.length; i++) {
    const hit = hits.has(i);
    const last = parts.at(-1);
    if (last && last.hit === hit) last.text += text[i];
    else parts.push({ text: text[i], hit });
  }
  return parts;
}

const PHRASES: [RegExp, ChallengeFilter][] = [
  [/\b(nobody solved|no solves|not solved by anyone|first blood)\b/, { fresh: true }],
  [/\b(has|with) files?\b/, { files: true }],
  [/\b(remote|connection|instance|netcat)\b/, { remote: true }],
  [/\b(unsolved|todo)\b/, { status: "unsolved" }],
  [/\bsolved\b/, { status: "solved" }],
];

export function parseFilter(query: string, categories: string[], authors: string[]): ChallengeFilter | null {
  let text = ` ${query.toLowerCase().replace(/\b(pts|points?)\b/g, " ")} `;
  const filter: ChallengeFilter = {};

  function take(pattern: RegExp) {
    const match = text.match(pattern);
    if (match) text = text.replace(match[0], " ");
    return match;
  }

  for (const [pattern, result] of PHRASES) if (take(pattern)) Object.assign(filter, result);

  const byName = text.match(/\bby\s+(\S+)/)?.[1];
  const author = authors.find((name) => name.toLowerCase() === byName);
  if (author) {
    filter.author = author;
    take(/\bby\s+\S+/);
  }

  const range = take(/(\d+)\s*(?:-|to)\s*(\d+)/);
  if (range) Object.assign(filter, { min: +range[1], max: +range[2] });
  const under = take(/(?:\b(?:under|below|less than|max)|<)\s*(\d+)/);
  if (under) filter.max = +under[1];
  const over = take(/(?:\b(?:over|above|more than|min)|>)\s*(\d+)/);
  if (over) filter.min = +over[1];

  for (const word of text.split(/\s+/)) {
    if (categories.includes(word)) filter.cat = word;
    if (DIFFICULTIES.includes(word) && !filter.diff?.includes(word)) filter.diff = [...(filter.diff ?? []), word];
  }

  return Object.keys(filter).length > 0 ? filter : null;
}

export function describeFilter(filter: ChallengeFilter): string {
  const words = [
    filter.status && formatLabel(filter.status).toLowerCase(),
    filter.diff?.map(formatLabel).join(" or "),
    filter.cat && formatLabel(filter.cat),
    "challenges",
    filter.fresh && "nobody has solved",
    filter.files && "with files",
    filter.remote && "that need a connection",
    filter.min != null && filter.max != null && `${filter.min}–${filter.max} pts`,
    filter.min != null && filter.max == null && `over ${filter.min} pts`,
    filter.max != null && filter.min == null && `under ${filter.max} pts`,
    filter.author && `by ${filter.author}`,
  ];
  return words.filter(Boolean).join(" ");
}
