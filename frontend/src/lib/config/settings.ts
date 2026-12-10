import type { PublicSettings } from "#library/types.js";

export type SettingsDraft = ReturnType<typeof fromSettings>;

export function fromSettings(source: PublicSettings) {
  return {
    ctf_name: source.ctf_name,
    ctf_start: toLocalInput(source.ctf_start),
    ctf_end: toLocalInput(source.ctf_end),
    registration: source.registration,
    max_team_size: source.max_team_size,
    rules: source.rules,
    theme: source.theme,
  };
}

export function toIso(local: string) {
  const date = new Date(local);
  return isNaN(date.getTime()) ? null : date.toISOString();
}

function toLocalInput(iso: string | null) {
  const date = new Date(iso ?? "");
  if (isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}
