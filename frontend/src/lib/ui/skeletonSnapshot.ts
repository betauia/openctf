const KEY = "openctf-skeletons";
const MAX_LENGTH = 200_000;
const MAX_SAME_SIBLINGS = 12;
const SKIPPED = new Set(["script", "style", "template", "noscript", "dialog"]);
const REPLACED = new Set(["svg", "img", "canvas", "video"]);

const signature = (element: Element) => `${element.localName}.${element.getAttribute("class")}`;

function dropped(element: Element) {
  return SKIPPED.has(element.localName) || element.hasAttribute("data-skeleton");
}

function rootSize() {
  return parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
}

function textBar(text: string) {
  const lead = /^\s/.test(text) ? " " : "";
  const trail = /\s$/.test(text) ? " " : "";
  const bar = document.createElement("span");
  bar.className = "sk-text";
  bar.textContent = lead + "x".repeat(text.trim().length) + trail;
  return bar;
}

function standIn(element: Element, rem: number) {
  const box = element.getBoundingClientRect();
  const { display, verticalAlign } = getComputedStyle(element);
  const stand = document.createElement("span");
  stand.className = element.getAttribute("class") ?? "";
  Object.assign(stand.style, {
    display: display === "inline" ? "inline-block" : display,
    verticalAlign,
    flexShrink: "0",
    width: `${box.width / rem}rem`,
    height: `${box.height / rem}rem`,
  });
  return stand;
}

function copyChildren(from: Node, to: Element, rem: number) {
  let previous = "";
  let run = 0;
  for (const child of from.childNodes) {
    if (child instanceof Element) {
      const current = signature(child);
      run = current === previous ? run + 1 : 1;
      previous = current;
      if (run > MAX_SAME_SIBLINGS) continue;
    }
    const stripped = strip(child, rem);
    if (stripped) to.append(stripped);
  }
}

function strip(node: Node, rem: number): Node | null {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent ?? "";
    return text.trim() ? textBar(text) : document.createTextNode(text);
  }
  if (!(node instanceof Element) || dropped(node)) return null;
  if (REPLACED.has(node.localName)) return standIn(node, rem);

  const copy = document.createElement(node.localName);
  for (const name of ["class", "style"]) {
    const value = node.getAttribute(name);
    if (value) copy.setAttribute(name, value);
  }
  copyChildren(node, copy, rem);
  return copy;
}

export function captureSnapshot(region: Element): string | null {
  if (region.querySelector("[data-skeleton]")) return null;
  const holder = document.createElement("div");
  copyChildren(region, holder, rootSize());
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
