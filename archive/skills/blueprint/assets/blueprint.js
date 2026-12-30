const MERMAID_URL = "https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs";
const TERM_SKIP = "code, pre, script, h1, h2, h3, dl.terms, summary, a, .term, .sd-ui";
const TERM_TIP_WIDTH = 380;
const MIN_ZOOM = 0.1;
const MAX_ZOOM = 8;

const design = document.getElementById("design");
const themeButton = document.getElementById("theme-toggle");
const THEME_KEY = "blueprint:theme";
const SUN = "M8 5.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM8 1.5V3M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1 1M11.6 11.6l1 1M3.4 12.6l1-1M11.6 4.4l1-1";
const MOON = "M13 9.6A5.5 5.5 0 0 1 6.4 3a5.5 5.5 0 1 0 6.6 6.6z";
const isMac = /Mac|iPhone|iPad/.test(navigator.platform);

const state = {
  viewer: null,
  figures: [],
  renders: 0,
  mermaid: null,
};

function element(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key === "class") node.className = value;
    else if (key === "text") node.textContent = value;
    else if (key === "html") node.innerHTML = value;
    else if (key === "dataset") Object.assign(node.dataset, value);
    else if (key.startsWith("on") && typeof value === "function") node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? "" : String(value));
  }
  node.append(...[children].flat().filter((child) => child !== null && child !== undefined && child !== false));
  return node;
}

const collapse = (text) => String(text ?? "").replace(/\s+/g, " ").trim();
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const systemDark = matchMedia("(prefers-color-scheme: dark)");
const darkScheme = () => (document.documentElement.dataset.theme ?? (systemDark.matches ? "dark" : "light")) === "dark";
const icon = (path) => `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${path}"/></svg>`;

function wrapTables() {
  for (const table of design.querySelectorAll("table")) {
    if (table.parentElement?.classList.contains("table-scroll")) continue;
    const wrapper = element("div", { class: "table-scroll" });
    table.replaceWith(wrapper);
    wrapper.append(table);
  }
}

const CHANGE_MARKS = { added: "+", changed: "~", removed: "−", moved: "→" };
const BLOCK_LABELS = [
  ["dl.terms", "Terms"],
  ["ol.decisions", "Decisions"],
];

function addBlockLabels() {
  for (const [selector, label] of BLOCK_LABELS) {
    for (const block of design.querySelectorAll(selector)) {
      if (block.previousElementSibling?.matches("h3, .block-label")) continue;
      block.before(element("p", { class: "sd-ui block-label", text: label }));
    }
  }
}

function addChangeLegends() {
  for (const section of sections()) {
    const kinds = new Set([...section.querySelectorAll("[data-change]")].map((node) => node.dataset.change));
    const shown = Object.keys(CHANGE_MARKS).filter((kind) => kinds.has(kind));
    if (!shown.length) continue;
    const legend = element("p", { class: "sd-ui change-legend" }, shown.map((kind) => element("span", {}, [element("b", { class: kind, text: CHANGE_MARKS[kind] }), kind])));
    (section.querySelector(":scope > h2 + .takeaway") ?? section.querySelector("h2"))?.after(legend);
  }
}

const CHEVRON = "M6 3.5 10.5 8 6 12.5";
const FOLD_ALL = "M4.5 2.5 8 6l3.5-3.5M4.5 13.5 8 10l3.5 3.5";
const UNFOLD_ALL = "M4.5 6 8 2.5 11.5 6M4.5 10 8 13.5 11.5 10";

function changeSummary(node, extra = "") {
  const counts = {};
  for (const entry of node.querySelectorAll("li[data-change]")) counts[entry.dataset.change] = (counts[entry.dataset.change] ?? 0) + 1;
  const parts = Object.entries(CHANGE_MARKS)
    .filter(([kind]) => counts[kind])
    .map(([kind, mark]) => element("span", { class: kind, text: `${mark}${counts[kind]}` }));
  return element("span", { class: `sd-ui tree-summary ${extra}`.trim() }, parts);
}

function treeDepth(item, tree) {
  let depth = 0;
  for (let node = item.parentElement; node !== tree; node = node.parentElement) {
    if (node.matches("li")) depth += 1;
  }
  return depth;
}

function addTreeRow(item, depth) {
  const folder = item.classList.contains("dir");
  const name = collapse(item.querySelector(":scope > code")?.textContent);
  const row = element("div", { class: "tree-row", style: `--depth: ${depth}` }, [...item.childNodes].filter((child) => !(child instanceof HTMLUListElement)));
  const lead = folder
    ? element("button", { class: "sd-ui tree-toggle", type: "button", "aria-expanded": "true", "aria-label": `Toggle ${name}`, html: icon(CHEVRON) })
    : element("span", { class: "tree-spacer" });
  row.prepend(element("span", { class: "tree-indent" }), lead);
  item.prepend(row);
  if (!folder) return;
  item.classList.add("tree-folder");
  row.append(changeSummary(item));
}

const toggleOf = (folder) => folder.querySelector(":scope > .tree-row > .tree-toggle");

function setFolded(folder, folded, deep = false) {
  for (const target of deep ? [folder, ...folder.querySelectorAll(".tree-folder")] : [folder]) {
    target.classList.toggle("folded", folded);
    toggleOf(target).setAttribute("aria-expanded", String(!folded));
  }
}

function onTreeClick(event) {
  const folder = event.target.closest(".tree-row")?.parentElement;
  if (!folder?.classList.contains("tree-folder")) return;
  setFolded(folder, !folder.classList.contains("folded"), event.altKey);
}

function onTreeKey(event) {
  const toggle = event.target.closest?.(".tree-toggle");
  if (!toggle || event.metaKey || event.ctrlKey || event.altKey) return;
  const folder = toggle.closest(".tree-folder");
  const folded = folder.classList.contains("folded");
  const parent = folder.parentElement.closest(".tree-folder");
  const toggles = [...event.currentTarget.querySelectorAll(".tree-toggle")].filter((node) => node.offsetParent);
  const index = toggles.indexOf(toggle);
  const moves = {
    ArrowRight: () => (folded ? setFolded(folder, false) : toggles[index + 1]?.focus()),
    ArrowLeft: () => (folded ? parent && toggleOf(parent).focus() : setFolded(folder, true)),
    ArrowDown: () => toggles[index + 1]?.focus(),
    ArrowUp: () => toggles[index - 1]?.focus(),
  };
  if (!moves[event.key]) return;
  event.preventDefault();
  moves[event.key]();
}

function treeHead(tree, frame) {
  const entries = [...tree.querySelectorAll("li:not(.dir)")];
  const [singular, plural] = entries.every((entry) => entry.dataset.anchor?.startsWith("file:")) ? ["file", "files"] : ["entry", "entries"];
  const total = element("span", { class: "tree-total" }, [`${entries.length} ${entries.length === 1 ? singular : plural}`, changeSummary(tree, "always")]);
  const foldAll = (folded) => () => {
    for (const folder of frame.querySelectorAll(".tree-folder")) setFolded(folder, folded);
  };
  const folders = tree.querySelector("li.dir")
    ? [
        tree.querySelector("li.dir li.dir") ? element("span", { class: "tree-hint", text: `${isMac ? "Option" : "Alt"}+click opens or closes every subfolder` }) : null,
        element("button", { class: "tree-action", type: "button", "aria-label": "Collapse all", "data-tip": "Collapse all", html: icon(FOLD_ALL), onclick: foldAll(true) }),
        element("button", { class: "tree-action", type: "button", "aria-label": "Expand all", "data-tip": "Expand all", html: icon(UNFOLD_ALL), onclick: foldAll(false) }),
      ]
    : [];
  return element("div", { class: "sd-ui tree-head" }, [total, ...folders]);
}

function enhanceTrees() {
  for (const tree of design.querySelectorAll("ul.tree")) {
    for (const item of tree.querySelectorAll("li")) addTreeRow(item, treeDepth(item, tree));
    const frame = element("div", { class: "tree-frame", onclick: onTreeClick, onkeydown: onTreeKey });
    tree.replaceWith(frame);
    frame.append(treeHead(tree, frame), tree);
  }
}

const CODE_RULES = [
  ["comment", /(?<![:\w/])\/\/[^\n]*|\/\*[\s\S]*?\*\//y],
  ["property", /(?:"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')(?=\s*:(?!:))/y],
  ["string", /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/y],
  ["property", /[A-Za-z_$][\w$-]*(?=\??\s*:(?!:))/y],
  ["keyword", /\b(?:true|false|null|undefined|const|let|var|type|interface|enum|export|import|from|return|async|await|new|extends|function)\b/y],
  ["method", /\b(?:GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\b/y],
  ["type", /\b(?:string|number|boolean|bigint|object|any|unknown|void|never|[A-Z][A-Za-z0-9_]*)\b/y],
  ["number", /\b\d+(?:\.\d+)?\b/y],
  ["operator", /=>|→|\.\.\.|\?\?|\|\||&&|[|&?=<>!+\-*%]/y],
  ["punctuation", /[{}[\]();,.:]/y],
];

const SQL_KEYWORDS = "select|from|where|join|left|right|inner|outer|full|cross|on|as|group|by|order|having|limit|offset|distinct|union|all|with|create|or|replace|view|materialized|table|index|unique|concurrently|drop|alter|add|column|constraint|primary|foreign|key|references|default|not|null|and|is|in|exists|between|like|insert|into|values|update|set|delete|returning|case|when|then|else|end|refresh|begin|commit|true|false";
const SQL_RULES = [
  ["comment", /--[^\n]*|\/\*[\s\S]*?\*\//y],
  ["string", /'(?:''|[^'])*'/y],
  ["keyword", new RegExp(`\\b(?:${SQL_KEYWORDS})\\b`, "iy")],
  ["type", /[A-Za-z_]\w*(?=\s*\()/y],
  ["property", /(?<=\.)[A-Za-z_]\w*/y],
  ["number", /\b\d+(?:\.\d+)?\b/y],
  ["operator", /<>|!=|<=|>=|\|\||::|[=<>+\-*\/%]/y],
  ["punctuation", /[(),;.]/y],
];

function tokenize(source, rules = CODE_RULES) {
  const nodes = [];
  let plain = "";
  let position = 0;
  const flush = () => {
    if (plain) nodes.push(document.createTextNode(plain));
    plain = "";
  };
  while (position < source.length) {
    let token = null;
    for (const [kind, pattern] of rules) {
      pattern.lastIndex = position;
      const match = pattern.exec(source);
      if (match?.[0]) {
        token = { kind, text: match[0] };
        break;
      }
    }
    if (!token) {
      plain += source[position];
      position += 1;
      continue;
    }
    flush();
    nodes.push(element("span", { class: `tok-${token.kind}`, text: token.text }));
    position += token.text.length;
  }
  flush();
  return nodes;
}

function showAgentContext() {
  for (const script of design.querySelectorAll('script[type="text/markdown"]')) {
    const code = element("code", { class: "language-text", text: script.textContent.replace(/^\n+|\s+$/g, "") });
    script.after(element("details", { class: "more agent-context" }, [element("summary", { text: "agent-context.md" }), element("pre", {}, code)]));
  }
}

function highlightCode() {
  for (const code of design.querySelectorAll("pre > code")) {
    if (code.dataset.highlighted || /\blanguage-(?:text|plain)\b/.test(code.className)) continue;
    code.replaceChildren(...tokenize(code.textContent, /\blanguage-sql\b/.test(code.className) ? SQL_RULES : CODE_RULES));
    code.dataset.highlighted = "true";
  }
}

function sections() {
  return [...design.querySelectorAll("section[data-anchor]")];
}

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function wordForms(word) {
  const escaped = escapeRegExp(word);
  return /\u00e3o$/i.test(word) ? `(?:${escaped}|${escaped.slice(0, -2)}\u00f5es)` : `${escaped}(?:e?s)?`;
}

function termPattern(name) {
  return new RegExp(`(?<![\\p{L}\\p{N}_])${name.split(/\s+/).map(wordForms).join("\\s+")}(?![\\p{L}\\p{N}_])`, "iu");
}

function glossary() {
  return [...design.querySelectorAll("dl.terms > dt")]
    .map((term) => {
      const name = collapse(term.textContent.replace(/\([^)]*\)/g, ""));
      const meaning = term.nextElementSibling?.matches("dd") ? collapse(term.nextElementSibling.textContent) : "";
      return { name, meaning, pattern: termPattern(name) };
    })
    .filter((term) => term.name.length > 2 && term.meaning)
    .sort((a, b) => b.name.length - a.name.length);
}

function textNodes(root, skip) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (node) => (node.parentElement?.closest(skip) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  return nodes;
}

function wrapFirst(root, pattern, build, skip) {
  for (const node of textNodes(root, skip)) {
    const match = pattern.exec(node.data);
    if (!match) continue;
    const word = node.splitText(match.index);
    word.splitText(match[0].length);
    const wrapper = build(word.data);
    word.replaceWith(wrapper);
    return wrapper;
  }
  return null;
}

function markFirstUse(root, term) {
  wrapFirst(root, term.pattern, (text) => element("span", { class: "term", tabindex: 0, "data-definition": term.meaning, text }), TERM_SKIP);
}

function placeTermTip(event) {
  const term = event.target.closest?.(".term");
  if (term) term.classList.toggle("flip", term.getBoundingClientRect().left > innerWidth - TERM_TIP_WIDTH);
}

function markTerms() {
  const terms = glossary();
  if (!terms.length) return;
  for (const section of sections()) {
    for (const term of terms) markFirstUse(section, term);
  }
  design.addEventListener("pointerover", placeTermTip);
  design.addEventListener("focusin", placeTermTip);
}

function buildToc() {
  const toc = document.getElementById("toc");
  const items = sections().map((section, index) => {
    section.id ||= section.dataset.anchor.replace(/^section:/, "").replace(/[^\w-]+/g, "-") || `section-${index + 1}`;
    const title = collapse(section.querySelector("h2")?.textContent) || section.id;
    return element("li", {}, element("a", { href: `#${section.id}` }, [element("span", { text: title })]));
  });
  toc.replaceChildren(element("ol", {}, items));
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        for (const link of toc.querySelectorAll("a")) link.classList.toggle("active", link.getAttribute("href") === `#${entry.target.id}`);
      }
    },
    { rootMargin: "0px 0px -70% 0px" },
  );
  for (const section of sections()) observer.observe(section);
}

function markAgentDecisions() {
  const heading = design.querySelector('section[data-anchor="section:decided-for-you"] > h2');
  const label = collapse(document.body.dataset.agentLabel);
  if (heading && label) heading.append(element("span", { class: "sd-ui agent-pill", text: label }));
}

function withChangeClasses(source) {
  if (!/^\s*(?:%%.*\n\s*)*(?:flowchart|graph)\b/.test(source)) return source;
  const definitions = ["added", "changed", "removed", "moved"].map((kind) => {
    const dash = kind === "removed" ? ",stroke-dasharray:5 3" : "";
    return `classDef ${kind} fill:${cssVar(`--${kind}-soft`)},stroke:${cssVar(`--${kind}`)},stroke-width:2px,color:${cssVar("--text")}${dash}`;
  });
  return `${source.trimEnd()}\n${definitions.join("\n")}\n`;
}

function toFigure(script) {
  const canvas = element("div", { class: "diagram-canvas" });
  const caption = script.dataset.caption ? element("figcaption", { text: script.dataset.caption }) : null;
  const node = element("figure", { class: "diagram", dataset: { ...script.dataset } }, [canvas, caption]);
  script.replaceWith(node);
  return { node, canvas, source: script.textContent };
}

function failFigure(figure, message) {
  figure.canvas.replaceChildren(element("div", {}, [element("p", { class: "diagram-error", text: `Diagram failed to render: ${collapse(message)}` }), element("pre", { text: figure.source })]));
}

function addFigureTools(figure) {
  if (figure.node.querySelector(".figure-tools")) return;
  const expand = element("button", { class: "icon-button", type: "button", "aria-label": "Open diagram in the viewer", html: `${icon("M9.5 2.5h4v4M13.5 2.5 9 7M6.5 13.5h-4v-4M2.5 13.5 7 9")}<span>Expand</span>`, onclick: () => openViewer(figure.node) });
  figure.node.append(element("div", { class: "sd-ui figure-tools" }, expand));
}

async function loadMermaid() {
  state.mermaid ??= import(MERMAID_URL).then((module) => module.default);
  return state.mermaid;
}

async function drawDiagrams() {
  if (!state.figures.length) return;
  let mermaid;
  try {
    mermaid = await loadMermaid();
  } catch (error) {
    state.mermaid = null;
    for (const figure of state.figures) failFigure(figure, `Mermaid did not load (${error.message})`);
    return;
  }
  state.renders += 1;
  mermaid.initialize({ startOnLoad: false, securityLevel: "strict", theme: darkScheme() ? "dark" : "neutral", fontFamily: cssVar("--font") });
  for (const [index, figure] of state.figures.entries()) {
    const id = `blueprint-diagram-${index}-${state.renders}`;
    try {
      await mermaid.parse(figure.source);
      const { svg, bindFunctions } = await mermaid.render(id, withChangeClasses(figure.source));
      figure.canvas.innerHTML = svg;
      bindFunctions?.(figure.canvas);
      addFigureTools(figure);
    } catch (error) {
      document.getElementById(`d${id}`)?.remove();
      failFigure(figure, error?.message ?? String(error));
    }
  }
}

async function renderDiagrams() {
  state.figures = [...design.querySelectorAll('script[type="text/x-mermaid"]')].map(toFigure);
  return drawDiagrams();
}

function syncThemeButton() {
  const dark = darkScheme();
  const label = dark ? "Switch to light theme" : "Switch to dark theme";
  themeButton.innerHTML = icon(dark ? SUN : MOON);
  themeButton.dataset.tip = label;
  themeButton.setAttribute("aria-label", label);
}

async function redrawForTheme() {
  closeViewer();
  syncThemeButton();
  await drawDiagrams();
}

function toggleTheme() {
  const next = darkScheme() ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {}
  redrawForTheme();
}

function naturalSize(svg) {
  const box = svg.viewBox?.baseVal;
  if (box?.width && box?.height) return { width: box.width, height: box.height };
  const rect = svg.getBoundingClientRect();
  return { width: rect.width, height: rect.height };
}

function applyViewer() {
  const viewer = state.viewer;
  viewer.stage.style.transform = `translate(${viewer.x}px, ${viewer.y}px) scale(${viewer.k})`;
  viewer.zoomLabel.textContent = `${Math.round(viewer.k * 100)}%`;
}

function zoomAt(factor, clientX, clientY) {
  const viewer = state.viewer;
  const next = clamp(viewer.k * factor, MIN_ZOOM, MAX_ZOOM);
  viewer.x = clientX - (clientX - viewer.x) * (next / viewer.k);
  viewer.y = clientY - (clientY - viewer.y) * (next / viewer.k);
  viewer.k = next;
  applyViewer();
}

function fitViewer(actual = false) {
  const viewer = state.viewer;
  const { width, height } = naturalSize(viewer.svg);
  const k = actual ? 1 : clamp(Math.min((innerWidth - 80) / width, (innerHeight - 140) / height), MIN_ZOOM, MAX_ZOOM);
  viewer.k = k;
  viewer.x = (innerWidth - width * k) / 2;
  viewer.y = Math.max(70, (innerHeight - height * k) / 2);
  applyViewer();
}

function openViewer(figure) {
  const svg = figure.querySelector(".diagram-canvas svg");
  if (!svg || state.viewer) return;
  const { width, height } = naturalSize(svg);
  const canvas = svg.parentElement;
  const saved = { width: svg.getAttribute("width"), height: svg.getAttribute("height"), style: svg.getAttribute("style") };
  const stage = element("div", { class: "viewer-stage" });
  const zoomLabel = element("span", { class: "viewer-zoom", text: "100%" });
  const button = (label, html, onclick) => element("button", { class: "icon-button", type: "button", "data-tip": label, "aria-label": label, html, onclick });
  const center = () => [innerWidth / 2, innerHeight / 2];
  const toolbar = element("div", { class: "sd-ui viewer-toolbar" }, [
    element("span", { class: "viewer-title", text: figure.dataset.caption || figure.dataset.anchor }),
    element("span", { class: "viewer-separator" }),
    button("Zoom out (−)", icon("M3.5 8h9"), () => zoomAt(1 / 1.25, ...center())),
    zoomLabel,
    button("Zoom in (+)", icon("M3.5 8h9M8 3.5v9"), () => zoomAt(1.25, ...center())),
    button("Fit to screen (0)", icon("M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10"), () => fitViewer()),
    button("Actual size (1)", "<span>1:1</span>", () => fitViewer(true)),
    element("span", { class: "viewer-separator" }),
    button("Close (Esc)", icon("M4 4l8 8M12 4l-8 8"), closeViewer),
  ]);
  const overlay = element("div", { class: "viewer", role: "dialog", "aria-modal": "true", "aria-label": figure.dataset.caption || "Diagram" }, [stage, toolbar, element("div", { class: "viewer-hint", text: `Drag to pan · pinch or ${isMac ? "⌘" : "Ctrl"} + scroll to zoom · Esc to close` })]);
  svg.style.maxWidth = "none";
  svg.setAttribute("width", String(width));
  svg.setAttribute("height", String(height));
  stage.append(svg);
  canvas.append(element("div", { class: "diagram-placeholder", text: "Open in the viewer" }));
  document.body.append(overlay);
  document.documentElement.style.overflow = "hidden";
  state.viewer = { figure, svg, canvas, saved, overlay, stage, zoomLabel, k: 1, x: 0, y: 0, pointers: new Map(), dragging: false };
  bindViewerGestures(overlay);
  fitViewer();
}

function closeViewer() {
  const viewer = state.viewer;
  if (!viewer) return;
  for (const [name, value] of Object.entries(viewer.saved)) {
    if (value === null) viewer.svg.removeAttribute(name);
    else viewer.svg.setAttribute(name, value);
  }
  viewer.canvas.replaceChildren(viewer.svg);
  viewer.overlay.remove();
  document.documentElement.style.overflow = "";
  state.viewer = null;
}

function bindViewerGestures(overlay) {
  const viewer = state.viewer;
  let start = null;
  let pinch = null;
  overlay.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      if (event.ctrlKey || event.metaKey) zoomAt(Math.exp(-event.deltaY * 0.01), event.clientX, event.clientY);
      else {
        viewer.x -= event.deltaX;
        viewer.y -= event.deltaY;
        applyViewer();
      }
    },
    { passive: false },
  );
  overlay.addEventListener("gesturestart", (event) => {
    event.preventDefault();
    pinch = { k: viewer.k };
  });
  overlay.addEventListener("gesturechange", (event) => {
    event.preventDefault();
    if (pinch) zoomAt((pinch.k * event.scale) / viewer.k, event.clientX, event.clientY);
  });
  overlay.addEventListener("pointerdown", (event) => {
    if (event.target.closest(".sd-ui")) return;
    event.preventDefault();
    getSelection()?.removeAllRanges();
    viewer.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    start = { x: event.clientX, y: event.clientY, vx: viewer.x, vy: viewer.y };
  });
  overlay.addEventListener("pointermove", (event) => {
    if (!viewer.pointers.has(event.pointerId)) return;
    const previous = viewer.pointers.get(event.pointerId);
    viewer.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (viewer.pointers.size === 2) {
      const [a, b] = [...viewer.pointers.values()];
      const other = [...viewer.pointers.entries()].find(([id]) => id !== event.pointerId)[1];
      const before = Math.hypot(previous.x - other.x, previous.y - other.y);
      const after = Math.hypot(a.x - b.x, a.y - b.y);
      if (before > 0) zoomAt(after / before, (a.x + b.x) / 2, (a.y + b.y) / 2);
      return;
    }
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (!viewer.dragging && Math.hypot(dx, dy) < 4) return;
    if (!viewer.dragging) overlay.setPointerCapture(event.pointerId);
    viewer.dragging = true;
    overlay.classList.add("dragging");
    viewer.x = start.vx + dx;
    viewer.y = start.vy + dy;
    applyViewer();
  });
  const release = (event) => {
    viewer.pointers.delete(event.pointerId);
    if (viewer.pointers.size === 0) {
      start = null;
      viewer.dragging = false;
      overlay.classList.remove("dragging");
    }
  };
  overlay.addEventListener("pointerup", release);
  overlay.addEventListener("pointercancel", release);
}

function onKeyDown(event) {
  const typing = event.target.closest?.("textarea, input, [contenteditable]");
  if (event.key === "Escape" && state.viewer) return closeViewer();
  if (typing || event.metaKey || event.ctrlKey || event.altKey) return;
  if (!state.viewer) return;
  const center = [innerWidth / 2, innerHeight / 2];
  if (event.key === "+" || event.key === "=") zoomAt(1.25, ...center);
  if (event.key === "-") zoomAt(1 / 1.25, ...center);
  if (event.key === "0") fitViewer();
  if (event.key === "1") fitViewer(true);
}

function bindUi() {
  themeButton.addEventListener("click", toggleTheme);
  systemDark.addEventListener("change", () => {
    if (!document.documentElement.dataset.theme) redrawForTheme();
  });
  syncThemeButton();
  document.addEventListener("keydown", onKeyDown);
  addEventListener("resize", () => {
    if (state.viewer) applyViewer();
  });
}

async function boot() {
  showAgentContext();
  wrapTables();
  highlightCode();
  addBlockLabels();
  addChangeLegends();
  markTerms();
  enhanceTrees();
  buildToc();
  markAgentDecisions();
  bindUi();
  await renderDiagrams();
}

boot();
