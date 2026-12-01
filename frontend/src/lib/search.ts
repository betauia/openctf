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
