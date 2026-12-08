import type { Action } from "svelte/action";

export const outsideClick: Action<HTMLElement, () => void> = (node, onoutside) => {
  const handle = (event: MouseEvent) => {
    if (!event.composedPath().includes(node)) onoutside();
  };
  window.addEventListener("click", handle);
  return { destroy: () => window.removeEventListener("click", handle) };
};

export function backdropClick(onbackdrop: () => void) {
  return (event: MouseEvent) => {
    if (event.target === event.currentTarget) onbackdrop();
  };
}
