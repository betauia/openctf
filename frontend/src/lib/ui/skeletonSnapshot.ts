const KEY = "openctf-skeletons";
const MAX_LENGTH = 200_000;
const SKIPPED = new Set(["script", "style", "template", "noscript", "dialog"]);
const REPLACED = new Set(["svg", "img", "canvas", "video"]);

function rootSize() {
  return parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
}

function strip(node: Node, rem: number): Node | null {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent ?? "";
    if (!text.trim()) return document.createTextNode(text);
    const bar = document.createElement("span");
    bar.className = "sk-text";
    bar.textContent = `${/^\s/.test(text) ? " " : ""}${"x".repeat(text.trim().length)}${/\s$/.test(text) ? " " : ""}`;
    return bar;
  }
  if (!(node instanceof Element) || SKIPPED.has(node.localName) || node.hasAttribute("data-skeleton")) return null;

  if (REPLACED.has(node.localName)) {
    const box = node.getBoundingClientRect();
    const { display, verticalAlign } = getComputedStyle(node);
    const placeholder = document.createElement("span");
    placeholder.className = node.getAttribute("class") ?? "";
    placeholder.style.cssText = `display:${display === "inline" ? "inline-block" : display};vertical-align:${verticalAlign};flex-shrink:0;width:${box.width / rem}rem;height:${box.height / rem}rem`;
    return placeholder;
  }

  const copy = document.createElement(node.localName);
  const className = node.getAttribute("class");
  const style = node.getAttribute("style");
  if (className) copy.setAttribute("class", className);
  if (style) copy.setAttribute("style", style);
  for (const child of node.childNodes) {
    const stripped = strip(child, rem);
    if (stripped) copy.append(stripped);
  }
  return copy;
}

export function captureSnapshot(region: Element): string | null {
  if (region.querySelector("[data-skeleton]")) return null;
  const rem = rootSize();
  const holder = document.createElement("div");
  for (const child of region.childNodes) {
    const stripped = strip(child, rem);
    if (stripped) holder.append(stripped);
  }
  const html = holder.innerHTML;
  return holder.childElementCount > 0 && html.length <= MAX_LENGTH ? html : null;
}

type Store = { version: string; pages: Record<string, string> };

function read(version: string): Store {
  try {
    const stored: Store | null = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (stored?.version === version) return stored;
  } catch {}
  return { version, pages: {} };
}

export function saveSnapshot(version: string, routeId: string, html: string) {
  const store = read(version);
  store.pages[routeId] = html;
  try {
    localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    return;
  }
}

export function loadSnapshot(version: string, routeId: string | null | undefined): string | null {
  return routeId ? (read(version).pages[routeId] ?? null) : null;
}
