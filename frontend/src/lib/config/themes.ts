import type { ThemeId } from "#library/types.js";

export const THEMES: { id: ThemeId; name: string; swatches: string[] }[] = [
  { id: "betauia", name: "BETA UiA", swatches: ["#0e1218", "#141922", "#1c222c", "#0085ff"] },
  { id: "openctf", name: "OpenCTF", swatches: ["#0b0b0c", "#121315", "#1a1b1e", "#8b7cff"] },
];

export function applyTheme(theme: ThemeId) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem("theme", theme);
  } catch {}
}
