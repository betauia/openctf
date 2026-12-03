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

export function validateDraft(values: SettingsDraft) {
  const name = values.ctf_name.trim();
  if (!name || name.length > 64) return "The CTF name must be 1-64 characters.";
  if (!values.ctf_start || !values.ctf_end) return "Set both a start and an end time.";
  if (new Date(values.ctf_start) >= new Date(values.ctf_end)) return "The end must be after the start.";
  if (!Number.isInteger(values.max_team_size) || values.max_team_size < 1) return "Max team size must be at least 1.";
  return "";
}

function toLocalInput(iso: string | null) {
  const date = new Date(iso ?? "");
  if (isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}
