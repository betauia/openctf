const KEEP_LOWER = new Set(["pwn", "rev"]);

export function formatLabel(label: string | null | undefined): string {
  if (!label) return "—";
  const lower = label.toLowerCase();
  if (KEEP_LOWER.has(lower)) return lower;
  return lower[0].toUpperCase() + lower.slice(1);
}

export function timeAgo(iso: string | null): string {
  if (!iso) return "—";
  const utc = iso.endsWith("Z") || iso.includes("+") ? iso : iso + "Z";
  const minutes = Math.floor((Date.now() - new Date(utc).getTime()) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export const pad2 = (n: number) => String(n).padStart(2, "0");

export const initial = (name: string) => name[0]?.toUpperCase() ?? "?";

export function errorMessage(cause: unknown, fallback: string): string {
  return cause instanceof Error ? cause.message : fallback;
}

export function formatDateTime(time: number | string): string {
  return new Date(time).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}
