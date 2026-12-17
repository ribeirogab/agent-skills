const MERMAID_URL = "https://cdn.jsdelivr.net/npm/mermaid@11.4.1/dist/mermaid.esm.min.mjs";
const TERM_SKIP = "code, pre, script, h1, h2, h3, dl.terms, summary, a, .term, .sd-ui";
const TERM_TIP_WIDTH = 380;
const MIN_ZOOM = 0.1;
const MAX_ZOOM = 8;
const THEME_KEY = "sketch-theme";
const SUN = "M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1.06 1.06M11.54 11.54l1.06 1.06M3.4 12.6l1.06-1.06M11.54 4.46l1.06-1.06M10.5 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z";
const MOON = "M13.5 9.6A5.6 5.6 0 0 1 6.4 2.5a5.6 5.6 0 1 0 7.1 7.1Z";
const EXPAND = "M9.5 2.5h4v4M13.5 2.5 9 7M6.5 13.5h-4v-4M2.5 13.5 7 9";
const CLOSE = "M4 4l8 8M12 4l-8 8";
const BACK = "M10 3.5 5.5 8l4.5 4.5";
const FORWARD = "M6 3.5 10.5 8 6 12.5";
const CHEVRON_DOWN = "M4.5 6.5 8 10l3.5-3.5";
const PAGE = "M4 2.5h5.5L12 5v8.5H4zM9.5 2.5V5H12M6 8h4M6 10.5h4";
const LINK = "M6.8 9.2a3 3 0 0 0 4.2 0l2-2a3 3 0 0 0-4.2-4.2l-.9.9M9.2 6.8a3 3 0 0 0-4.2 0l-2 2a3 3 0 0 0 4.2 4.2l.9-.9";
const DECK_NEXT = new Set(["ArrowRight", "ArrowDown", "PageDown", " "]);
const DECK_PREVIOUS = new Set(["ArrowLeft", "ArrowUp", "PageUp"]);
const FIT_FLOOR = 0.75;
const FIT_PASSES = 4;
const MAGNIFY_START = 2;
const MAGNIFY_MIN = 1.25;
const MAGNIFY_MAX = 5;
const PAGE_WIDTH = 1280;
const MEDIA_SELECTOR = "figure.diagram > video, figure.diagram > img, .page-frame > iframe, .before-after img";
const MEDIA_STEPS = { ArrowLeft: -1, ArrowRight: 1 };

const design = document.getElementById("design");
const isMac = /Mac|iPhone|iPad/.test(navigator.platform);

const state = {
  viewer: null,
  media: null,
  figures: [],
  renders: 0,
  mermaid: null,
  colorProbe: null,
  magnify: 0,
  pointer: { x: 0, y: 0 },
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

function hexOf(color) {
  const probe = (state.colorProbe ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true }));
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = "#000";
  probe.fillStyle = color;
  probe.fillRect(0, 0, 1, 1);
  const channels = [...probe.getImageData(0, 0, 1, 1).data];
  if (channels[3] === 255) channels.pop();
  return `#${channels.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
}

const hexColor = (name) => hexOf(cssVar(name));

function mixHex(first, second, weight) {
  const channels = (hex) => hex.slice(1, 7).match(/../g).map((pair) => parseInt(pair, 16));
  const [a, b] = [channels(first), channels(second)];
  return `#${a.map((value, index) => Math.round(value * weight + b[index] * (1 - weight)).toString(16).padStart(2, "0")).join("")}`;
}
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
    const code = element("code", { class: "language-text", text: script.textContent.replace(/^\n+|\s+$/g, "").replace(/<\\(?=\/script|!--)/gi, "<") });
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

const DECISION_SHOWN_COLUMNS = 2;

function decisionToggle(label) {
  return element("button", { class: "sd-ui decision-toggle", type: "button", "aria-expanded": "false", "aria-label": label, html: icon(CHEVRON_DOWN) });
}

function foldDecisionRow(row, labels) {
  const cells = [...row.cells];
  const hidden = cells.slice(DECISION_SHOWN_COLUMNS);
  const details = element("dl", { class: "decision-details", hidden: true }, hidden.flatMap((cell, index) => [element("dt", { text: labels[index] }), element("dd", {}, [...cell.childNodes])]));
  hidden.forEach((cell) => cell.remove());
  cells[DECISION_SHOWN_COLUMNS - 1].append(details);
  row.append(element("td", { class: "decision-toggle-cell" }, decisionToggle(`Toggle decision ${collapse(cells[0].textContent)}`)));
}

function setDecisionOpen(row, open) {
  row.classList.toggle("open", open);
  row.querySelector(".decision-details").hidden = !open;
  row.querySelector(".decision-toggle").setAttribute("aria-expanded", String(open));
}

function paintDecisionToggleAll(table) {
  const button = table.querySelector(".decision-toggle-all");
  const open = [...table.tBodies[0].rows].every((row) => row.classList.contains("open"));
  const label = open ? "Collapse all" : "Expand all";
  button.innerHTML = icon(open ? FOLD_ALL : UNFOLD_ALL);
  button.setAttribute("aria-label", label);
  button.dataset.tip = label;
}

function isSelectingText(event) {
  return !event.target.closest(".decision-toggle") && getSelection().toString() !== "";
}

function onDecisionClick(event) {
  const table = event.currentTarget;
  if (event.target.closest(".decision-toggle-all")) {
    const open = ![...table.tBodies[0].rows].every((row) => row.classList.contains("open"));
    for (const row of table.tBodies[0].rows) setDecisionOpen(row, open);
  } else {
    const row = event.target.closest("tbody tr");
    if (!row || event.target.closest("a, .decision-details") || isSelectingText(event)) return;
    setDecisionOpen(row, !row.classList.contains("open"));
  }
  paintDecisionToggleAll(table);
}

function foldDecisionDetails() {
  const table = design.querySelector('section[data-anchor="section:decided-for-you"] table');
  const headers = [...(table?.tHead?.rows[0]?.cells ?? [])];
  const rows = [...(table?.tBodies[0]?.rows ?? [])];
  if (headers.length <= DECISION_SHOWN_COLUMNS || !rows.length || rows.some((row) => row.cells.length !== headers.length)) return;
  const hidden = headers.slice(DECISION_SHOWN_COLUMNS);
  const labels = hidden.map((cell) => collapse(cell.textContent));
  hidden.forEach((cell) => cell.remove());
  for (const row of rows) foldDecisionRow(row, labels);
  table.tHead.rows[0].append(element("th", { class: "decision-toggle-cell" }, element("button", { class: "sd-ui tree-action decision-toggle-all", type: "button" })));
  table.classList.add("decisions-folded");
  table.addEventListener("click", onDecisionClick);
  paintDecisionToggleAll(table);
}

function darkStyle(rules) {
  const style = new Map(rules.replace(/;\s*$/, "").split(",").map((rule) => {
    const [key, ...value] = rule.split(":");
    return [key.trim(), value.join(":").trim()];
  }));
  const tone = style.get("stroke") ?? style.get("fill");
  if (style.has("fill")) style.set("fill", mixHex(hexOf(tone), hexColor("--plate"), 0.16));
  if (style.has("stroke")) style.set("stroke", mixHex(hexOf(style.get("stroke")), "#ffffff", 0.7));
  if (style.has("color")) style.set("color", hexColor("--text"));
  return [...style].map(([key, value]) => `${key}:${value}`).join(",");
}

function forTheme(source) {
  if (currentTheme() !== "dark") return source;
  return source.replace(/^(\s*(?:style|classDef|linkStyle)\s+\S+\s+)(.+)$/gm, (_, head, rules) => head + darkStyle(rules));
}

function withChangeClasses(source) {
  if (!/^\s*(?:%%.*\n\s*)*(?:flowchart|graph)\b/.test(source)) return source;
  const definitions = ["added", "changed", "removed", "moved"].map((kind) => {
    const dash = kind === "removed" ? ",stroke-dasharray:5 3" : "";
    return `classDef ${kind} fill:${hexColor(`--${kind}-soft`)},stroke:${hexColor(`--${kind}`)},stroke-width:2px,color:${hexColor("--text")}${dash}`;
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
  const expand = element("button", { class: "icon-button", type: "button", "aria-label": "Open diagram in the viewer", html: `${icon(EXPAND)}<span>Expand</span>`, onclick: () => openViewer(figure.node) });
  figure.node.append(element("div", { class: "sd-ui figure-tools" }, expand));
}

async function loadMermaid() {
  state.mermaid ??= import(MERMAID_URL).then((module) => module.default);
  return state.mermaid;
}

function mermaidTheme() {
  if (currentTheme() !== "dark") return { theme: "neutral" };
  const panel = hexColor("--surface-2");
  return { theme: "dark", themeVariables: { clusterBkg: panel, clusterBorder: hexColor("--border"), edgeLabelBackground: hexColor("--plate"), rowOdd: hexColor("--surface"), rowEven: panel } };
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
  mermaid.initialize({ startOnLoad: false, securityLevel: "strict", fontFamily: cssVar("--font"), ...mermaidTheme() });
  for (const [index, figure] of state.figures.entries()) {
    const id = `sketch-diagram-${index}-${state.renders}`;
    try {
      await mermaid.parse(figure.source);
      const { svg, bindFunctions } = await mermaid.render(id, withChangeClasses(forTheme(figure.source)));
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

function mediaTitle(media) {
  const holder = media.closest("figure, .before-after > div");
  return collapse(holder?.querySelector("figcaption, h3")?.textContent) || media.getAttribute("alt") || media.getAttribute("title") || media.getAttribute("aria-label") || "Media";
}

function enhanceMedia() {
  for (const figure of design.querySelectorAll("figure.diagram")) {
    const media = figure.querySelector(":scope > video, :scope > img, :scope > .page-frame > iframe");
    if (!media || figure.querySelector(".figure-tools")) continue;
    const expand = element("button", { class: "icon-button", type: "button", "aria-label": "Open in the viewer", html: `${icon(EXPAND)}<span>Expand</span>`, onclick: () => openMedia(media) });
    figure.append(element("div", { class: "sd-ui figure-tools" }, expand));
  }
  for (const image of design.querySelectorAll("figure.diagram > img, .before-after img")) image.addEventListener("click", () => openMedia(image));
}

function viewerCopy(media) {
  if (media.tagName === "VIDEO") return media;
  if (media.tagName === "IFRAME") return element("iframe", { src: media.getAttribute("src"), title: media.title, sandbox: media.getAttribute("sandbox") });
  return media.cloneNode();
}

function mediaGroup(media) {
  const root = media.closest("[data-proofs], .slide, .card") ?? media.closest("figure, .before-after");
  const group = root ? [...root.querySelectorAll(MEDIA_SELECTOR)] : [];
  return group.includes(media) ? group : [media];
}

function thumbnailOf(media) {
  const src = media.getAttribute("src");
  if (media.tagName === "IMG") return element("img", { src, alt: "" });
  if (media.tagName === "VIDEO") return element("video", { src: src.startsWith("data:") ? src : `${src}#t=0.1`, muted: true, playsinline: true, preload: "metadata" });
  return element("span", { html: icon(PAGE) });
}

function thumbnail(media) {
  const label = mediaTitle(media);
  return element("button", { class: "viewer-thumb", type: "button", title: label, "aria-label": label, onclick: () => showMedia(media) }, thumbnailOf(media));
}

function openMedia(media) {
  if (!media || state.viewer || state.media) return;
  if (state.magnify) setMagnify(0);
  const group = mediaGroup(media);
  const thumbs = group.length > 1 ? group.map(thumbnail) : [];
  const title = element("span", { class: "viewer-title" });
  const count = element("span", { class: "viewer-count", hidden: group.length < 2 });
  const close = element("button", { class: "icon-button", type: "button", "data-tip": "Close (Esc)", "aria-label": "Close (Esc)", html: icon(CLOSE), onclick: closeMedia });
  const toolbar = element("div", { class: "sd-ui viewer-toolbar" }, [title, count, element("span", { class: "viewer-separator" }), close]);
  const stepper = (label, path, offset) => element("button", { class: "sd-ui viewer-step", type: "button", "aria-label": label, html: icon(path), dataset: { step: String(offset) }, onclick: () => stepMedia(offset) });
  const steps = group.length > 1 ? [stepper("Previous (←)", BACK, -1), stepper("Next (→)", FORWARD, 1)] : [];
  const closeOutside = (event) => {
    if (event.target === event.currentTarget) closeMedia();
  };
  const strip = thumbs.length ? element("div", { class: "sd-ui viewer-strip" }, thumbs) : null;
  const overlay = element("div", { class: `viewer media-viewer${steps.length ? " carousel" : ""}`, role: "dialog", "aria-modal": "true", onclick: closeOutside }, [toolbar, ...steps, strip]);
  document.body.append(overlay);
  document.documentElement.style.overflow = "hidden";
  state.media = { group, overlay, title, count, steps, thumbs, media: null, shown: null, placeholder: null };
  showMedia(media);
}

function releaseMedia(open) {
  if (open.placeholder) open.placeholder.replaceWith(open.media);
  else open.shown?.remove();
}

function showMedia(media) {
  const open = state.media;
  if (!media || media === open.media) return;
  if (state.magnify) setMagnify(0);
  if (open.media?.tagName === "VIDEO") open.media.pause();
  releaseMedia(open);
  const label = mediaTitle(media);
  const index = open.group.indexOf(media);
  const shown = viewerCopy(media);
  const placeholder = media.tagName === "VIDEO" ? element("div", { class: "diagram-placeholder", text: "Open in the viewer" }) : null;
  if (placeholder) media.replaceWith(placeholder);
  open.overlay.prepend(shown);
  open.overlay.setAttribute("aria-label", label);
  open.title.textContent = label;
  open.count.textContent = `${index + 1} / ${open.group.length}`;
  for (const button of open.steps) {
    const target = index + Number(button.dataset.step);
    button.disabled = target < 0 || target >= open.group.length;
  }
  open.thumbs.forEach((thumb, position) => thumb.setAttribute("aria-current", String(position === index)));
  open.thumbs[index]?.scrollIntoView({ block: "nearest", inline: "nearest" });
  Object.assign(open, { media, shown, placeholder });
}

function stepMedia(offset) {
  const open = state.media;
  showMedia(open.group[open.group.indexOf(open.media) + offset]);
}

function revealTabOf(media) {
  const panel = media.closest('[role="tabpanel"]');
  const tab = panel?.hidden ? document.querySelector(`[role="tab"][aria-controls="${panel.id}"]`) : null;
  if (tab) selectTab(tab);
}

function closeMedia() {
  const open = state.media;
  if (!open) return;
  if (state.magnify) setMagnify(0);
  releaseMedia(open);
  open.overlay.remove();
  document.documentElement.style.overflow = "";
  state.media = null;
  revealTabOf(open.media);
}

function firstShown(root, selector) {
  return [...root.querySelectorAll(selector)].find((node) => !node.closest("[hidden]"));
}

function selectTab(tab) {
  for (const other of tab.closest('[role="tablist"]').querySelectorAll('[role="tab"]')) {
    const chosen = other === tab;
    const panel = document.getElementById(other.getAttribute("aria-controls"));
    other.setAttribute("aria-selected", String(chosen));
    panel.hidden = !chosen;
    if (!chosen) for (const video of panel.querySelectorAll("video")) video.pause();
  }
  const panel = document.getElementById(tab.getAttribute("aria-controls"));
  if (panel.closest(".deck")) panel.querySelector("video")?.play().catch(() => {});
}

function bindTabs() {
  design.addEventListener("click", (event) => {
    const tab = event.target.closest('[role="tab"]');
    if (tab) selectTab(tab);
  });
}

function bindFilters() {
  const buttons = [...design.querySelectorAll("button[data-filter]")];
  if (!buttons.length) return;
  let active = buttons.find((button) => button.getAttribute("aria-pressed") === "true")?.dataset.filter ?? "";
  const apply = (value) => {
    active = value;
    for (const button of buttons) button.setAttribute("aria-pressed", String(button.dataset.filter === value));
    for (const node of design.querySelectorAll("[data-filter-key]")) node.hidden = Boolean(value) && node.dataset.filterKey !== value;
  };
  for (const button of buttons) button.addEventListener("click", () => apply(button.dataset.filter === active ? "" : button.dataset.filter));
  apply(active);
}

function closeMenus(except) {
  for (const menu of document.querySelectorAll(".menu")) {
    if (menu === except) continue;
    menu.querySelector(".menu-list").hidden = true;
    menu.querySelector(".menu-trigger").setAttribute("aria-expanded", "false");
  }
}

function bindMenus() {
  const menus = [...design.querySelectorAll(".menu")];
  if (!menus.length) return;
  for (const menu of menus) {
    const trigger = menu.querySelector(".menu-trigger");
    const list = menu.querySelector(".menu-list");
    const options = [...list.querySelectorAll(":scope > button, :scope > a")];
    if (menu.matches(".deck-links")) trigger.insertAdjacentHTML("afterbegin", icon(LINK));
    else trigger.insertAdjacentHTML("beforeend", icon(CHEVRON_DOWN));
    trigger.addEventListener("click", () => {
      const opening = list.hidden;
      closeMenus();
      list.hidden = !opening;
      trigger.setAttribute("aria-expanded", String(opening));
      if (opening) options[0]?.focus();
    });
    for (const option of options) option.addEventListener("click", () => {
      closeMenus();
      trigger.focus();
    });
  }
  document.addEventListener("click", (event) => closeMenus(event.target.closest?.(".menu")));
  document.addEventListener(
    "keydown",
    (event) => {
      const open = menus.find((menu) => !menu.querySelector(".menu-list").hidden);
      if (!open) return;
      const options = [...open.querySelectorAll(".menu-list > button, .menu-list > a")];
      const index = options.indexOf(document.activeElement);
      if (event.key === "Escape") {
        closeMenus();
        open.querySelector(".menu-trigger").focus();
      } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        options[clamp(index + (event.key === "ArrowDown" ? 1 : -1), 0, options.length - 1)].focus();
      } else return;
      event.preventDefault();
      event.stopPropagation();
    },
    true,
  );
}

function keyBelongsToTarget(event) {
  const target = event.target;
  if (target.closest?.("textarea, input, select, [contenteditable]")) return true;
  if (target.closest?.("video")) return DECK_NEXT.has(event.key) || DECK_PREVIOUS.has(event.key);
  return (event.key === " " || event.key === "Enter") && Boolean(target.closest?.("button, a, summary, [role='button']"));
}

function setDeckZoom() {
  document.documentElement.style.setProperty("--deck-zoom", String(clamp(Math.min(innerWidth / 1280, innerHeight / 760), 1, 1.6)));
}

function fitSlide(slide) {
  if (!slide.hasAttribute("data-fit")) return;
  slide.style.removeProperty("--fit");
  const scale = design.style.transform ? state.magnify : 1;
  let fit = 1;
  for (let pass = 0; pass < FIT_PASSES && fit > FIT_FLOOR; pass += 1) {
    const room = design.clientHeight / (slide.getBoundingClientRect().height / scale);
    if (room >= 1) return;
    fit = Math.max(fit * room, FIT_FLOOR);
    slide.style.setProperty("--fit", String(fit));
  }
}

function toggleFullScreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.();
}

function playOnly(slide) {
  for (const video of design.querySelectorAll(".deck video")) {
    if (!slide.contains(video)) video.pause();
  }
  firstShown(slide, "figure.diagram > video")?.play().catch(() => {});
}

function magnifierTarget() {
  return state.media?.shown ?? design;
}

function aimMagnifier() {
  const target = magnifierTarget();
  target.style.transformOrigin = `${state.pointer.x - target.offsetLeft}px ${state.pointer.y - target.offsetTop}px`;
}

function magnifierLabel(level) {
  return level ? `Zoom ${level.toFixed(1).replace(".0", "").replace(".", ",")}×` : "Zoom";
}

function setMagnify(level) {
  state.magnify = level ? clamp(level, MAGNIFY_MIN, MAGNIFY_MAX) : 0;
  document.body.classList.toggle("magnified", Boolean(state.magnify));
  aimMagnifier();
  magnifierTarget().style.transform = state.magnify ? `scale(${state.magnify})` : "";
  for (const button of document.querySelectorAll(".magnifier")) {
    button.setAttribute("aria-pressed", String(Boolean(state.magnify)));
    button.firstChild.textContent = magnifierLabel(state.magnify);
  }
}

function onMagnifierKey(event) {
  if (state.viewer || event.metaKey || event.ctrlKey || event.altKey || keyBelongsToTarget(event)) return;
  if (event.key === "z" || event.key === "Z") setMagnify(state.magnify ? 0 : MAGNIFY_START);
  else if (state.magnify && event.key === "Escape") setMagnify(0);
  else if (state.magnify && (event.key === "+" || event.key === "=")) setMagnify(state.magnify * 1.25);
  else if (state.magnify && event.key === "-") setMagnify(state.magnify / 1.25);
  else return;
  event.preventDefault();
  event.stopPropagation();
}

function createMagnifier() {
  const button = element("button", { class: "bar-button deck-tool magnifier", type: "button", "aria-pressed": "false" }, [element("span", { text: magnifierLabel(0) }), element("kbd", { text: "Z" })]);
  button.addEventListener("click", () => {
    if (!state.magnify) state.pointer = { x: design.offsetLeft + design.clientWidth / 2, y: design.offsetTop + design.clientHeight / 2 };
    setMagnify(state.magnify ? 0 : MAGNIFY_START);
  });
  state.pointer = { x: innerWidth / 2, y: innerHeight / 2 };
  addEventListener(
    "pointermove",
    (event) => {
      state.pointer = { x: event.clientX, y: event.clientY };
      if (state.magnify) aimMagnifier();
    },
    { passive: true },
  );
  addEventListener(
    "wheel",
    (event) => {
      if (!state.magnify) return;
      event.preventDefault();
      setMagnify(state.magnify * (event.deltaY < 0 ? 1.15 : 1 / 1.15));
    },
    { passive: false },
  );
  document.addEventListener("keydown", onMagnifierKey, true);
  return button;
}

function fitPageFrame(box) {
  const frame = box.querySelector("iframe");
  const scale = box.clientWidth / PAGE_WIDTH;
  if (!frame || !scale) return;
  frame.style.width = `${PAGE_WIDTH}px`;
  frame.style.height = `${box.clientHeight / scale}px`;
  frame.style.transform = `scale(${scale})`;
}

function releaseFrameFocus() {
  if (document.activeElement?.tagName === "IFRAME") document.activeElement.blur();
}

function bindPageFrames() {
  const boxes = design.querySelectorAll(".page-frame");
  if (!boxes.length) return;
  const observer = new ResizeObserver((entries) => entries.forEach((entry) => fitPageFrame(entry.target)));
  boxes.forEach((box) => observer.observe(box));
  addEventListener("pointermove", releaseFrameFocus, { passive: true });
}

const NOTES_PREFIX = "sketch-notes:";
const PENCIL = "M3 13h2.6l7-7a1.8 1.8 0 0 0-2.6-2.6l-7 7zM9.4 4.6l2 2";
const notes = { key: "", entries: {} };

function loadNotes(key) {
  notes.key = NOTES_PREFIX + key;
  try {
    notes.entries = JSON.parse(localStorage.getItem(notes.key) || "{}");
  } catch {
    notes.entries = {};
  }
}

function saveNotes() {
  try {
    localStorage.setItem(notes.key, JSON.stringify(notes.entries));
    return true;
  } catch {
    return false;
  }
}

const noteOf = (id) => notes.entries[id]?.text ?? "";
const hasNote = (id) => Boolean(noteOf(id).trim());

function paintNoteMarks() {
  for (const mark of document.querySelectorAll(".deck-mark[data-slide]")) mark.classList.toggle("noted", hasNote(mark.dataset.slide));
}

function writeNote(id, text) {
  notes.entries[id] = { text, at: new Date().toISOString() };
  const saved = saveNotes();
  for (const state of document.querySelectorAll(".notes-state")) state.hidden = saved;
  paintNoteMarks();
}

function slideHeading(slide) {
  if (!slide.querySelector(":scope > .badges, :scope > .board-head")) return slide.getAttribute("aria-label");
  const heading = slide.querySelector("h1");
  const own = heading ? [...heading.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent).join("") : "";
  return collapse(own) || slide.getAttribute("aria-label");
}

function slideRef(slide) {
  return collapse(slide.querySelector(":scope > .badges .ref")?.textContent).replaceAll("\u2011", "-");
}

function slideName(slide) {
  return [slideRef(slide), slideHeading(slide)].filter(Boolean).join(" · ");
}

function notedSlides(slides) {
  return slides.filter((slide) => hasNote(slide.id));
}

function notesMarkdown(slides) {
  const parts = notedSlides(slides).map((slide) => `## ${slideName(slide)}\n\n${noteOf(slide.id).trim()}`);
  return [`# Notes · ${document.title}`, ...parts].join("\n\n") + "\n";
}

function copyText(text) {
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text);
  const field = element("textarea", { class: "sd-ui", readonly: true, style: "position:fixed;opacity:0" });
  field.value = text;
  document.body.append(field);
  field.select();
  document.execCommand("copy");
  field.remove();
  return Promise.resolve();
}

function confirmAction(button, label) {
  const idle = button.textContent;
  button.textContent = label;
  setTimeout(() => (button.textContent = idle), 1400);
}

function downloadText(text, name) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/markdown" }));
  element("a", { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function noteField(id, label, rows) {
  const field = element("textarea", { rows, spellcheck: true, "aria-label": `Note · ${label}` });
  field.value = noteOf(id);
  field.addEventListener("input", () => writeNote(id, field.value));
  return field;
}

function notesEntry(slide) {
  const field = noteField(slide.id, slideName(slide), 3);
  field.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    field.blur();
  });
  const ref = slideRef(slide);
  const head = element("button", { type: "button", dataset: { goto: slide.id } }, [
    element("span", { class: "status-icon", dataset: { status: slide.dataset.status ?? "" }, "aria-hidden": "true" }),
    ref ? element("code", { text: ref }) : null,
    element("span", { text: slideHeading(slide) }),
  ]);
  return element("li", { class: "notes-entry" }, [head, field]);
}

function notesSlideBody(holder, slides) {
  const others = slides.filter((slide) => slide !== holder);
  const written = notedSlides(others);
  const name = `${notes.key.slice(NOTES_PREFIX.length)}.md`;
  const copy = element("button", { type: "button", disabled: !written.length, text: "Copy", onclick: (event) => {
    const button = event.currentTarget;
    copyText(notesMarkdown(others)).then(() => confirmAction(button, "Copied"));
  } });
  const save = element("button", { type: "button", disabled: !written.length, text: "Download .md", onclick: () => downloadText(notesMarkdown(others), name) });
  const head = element("header", { class: "board-head" }, [
    element("h1", { text: "Notes" }),
    element("p", { class: "lede", text: String(written.length) }),
    element("div", { class: "notes-actions" }, [copy, save]),
  ]);
  const list = written.length ? element("ol", { class: "notes-list" }, written.map(notesEntry)) : element("p", { class: "empty", html: "No notes. Press <kbd>N</kbd> on a slide." });
  holder.replaceChildren(head, list);
}

function bootNotes(deck, slides, holder) {
  const where = element("span");
  const field = element("textarea", { id: "notes-field", rows: 6, spellcheck: true });
  const failed = element("span", { class: "notes-state", hidden: true, text: "Not saved in this browser" });
  const panel = element("section", { class: "sd-ui notes-panel", hidden: true }, [
    element("header", {}, [element("label", { for: "notes-field", text: "Note" }), where]),
    field,
    element("footer", {}, [failed, element("span", { html: "<kbd>Esc</kbd> fecha" })]),
  ]);
  const button = element("button", { class: "icon-button notes-button", type: "button", "aria-expanded": "false", "aria-controls": "notes-field", "aria-label": "Add a note (N)" }, [element("span", { html: icon(PENCIL) }), element("span", { text: "Note" }), element("kbd", { text: "N" })]);
  let current = null;

  function toggle(open = panel.hidden) {
    if (open && current === holder) return;
    panel.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
    if (open) {
      field.focus();
      field.setSelectionRange(field.value.length, field.value.length);
    } else if (document.activeElement === field) field.blur();
  }

  function follow(slide) {
    current = slide;
    button.disabled = slide === holder;
    if (slide === holder) {
      toggle(false);
      notesSlideBody(holder, slides);
    }
    field.value = noteOf(slide.id);
    where.textContent = slideName(slide);
    button.classList.toggle("noted", hasNote(slide.id));
  }

  field.addEventListener("input", () => {
    writeNote(current.id, field.value);
    button.classList.toggle("noted", hasNote(current.id));
  });
  field.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    toggle(false);
  });
  button.addEventListener("click", () => toggle());
  document.addEventListener("pointerdown", (event) => {
    if (!panel.hidden && !panel.contains(event.target) && !button.contains(event.target)) toggle(false);
  });
  document.body.append(panel);
  paintNoteMarks();
  return { button, toggle, follow };
}

function proofMedia(thumb) {
  const holder = thumb?.closest("[data-proofs]");
  return holder ? [...holder.querySelectorAll(MEDIA_SELECTOR)][Number(thumb.dataset.proof)] : null;
}

function openProof(thumb) {
  const media = proofMedia(thumb);
  openMedia(media);
  if (media?.tagName === "VIDEO") media.play().catch(() => {});
}

function bindProofStrips() {
  design.addEventListener("click", (event) => {
    const thumb = event.target.closest(".proof-thumb");
    if (thumb) openProof(thumb);
  });
}

function bootDeck() {
  const deck = design.querySelector(".deck");
  if (!deck) return;
  const notesHolder = deck.dataset.notes ? element("article", { class: "slide notes-slide", id: "notes", dataset: { status: "notes" }, "aria-label": "Notes" }) : null;
  if (notesHolder) {
    loadNotes(deck.dataset.notes);
    deck.append(notesHolder);
  }
  const slides = [...deck.querySelectorAll(":scope > .slide")];
  slides.forEach((slide, index) => (slide.id ||= `slide-${index + 1}`));
  const main = slides.filter((slide) => !slide.dataset.detail);
  const excluded = new Set();
  const included = (slide) => !excluded.has(slide.dataset.status);
  const byId = (id) => slides.find((slide) => slide.id === id);
  const parentOf = (slide) => byId(slide.dataset.detail) ?? slide;
  const row = (slide) => (slide.dataset.detail ? slides.filter((other) => other.dataset.detail === slide.dataset.detail) : main).filter(included);
  let current = null;
  const fitted = new Set();
  const button = (label, html, onclick) => element("button", { class: "icon-button", type: "button", "aria-label": label, html, onclick });
  const step = (offset) => {
    const siblings = row(current);
    show(siblings[(siblings.indexOf(current) + offset + siblings.length) % siblings.length]);
  };
  const back = button("Back (Esc)", `${icon(CLOSE)}<span>Back</span>`, () => show(parentOf(current)));
  const previous = button("Previous (←)", `${icon(BACK)}<span>Previous</span>`, () => step(-1));
  const next = button("Next (→)", `<span>Next</span>${icon(FORWARD)}`, () => step(1));
  const marks = main.map((slide, index) =>
    element("button", { class: "deck-mark", type: "button", dataset: { status: slide.dataset.status ?? "", slide: slide.id }, title: slide.getAttribute("aria-label"), "aria-label": `${index + 1}. ${slide.getAttribute("aria-label")}`, onclick: () => show(slide) }),
  );
  const count = element("span", { class: "deck-count" });
  const magnifier = createMagnifier();
  const fullScreen = element("button", { class: "bar-button deck-tool", type: "button", onclick: toggleFullScreen }, [element("span", { text: "Full screen" }), element("kbd", { text: "F" })]);
  const notesUi = notesHolder ? bootNotes(deck, slides, notesHolder) : null;
  const side = element("div", { class: "deck-side" }, [notesUi?.button, next]);
  document.body.append(element("footer", { class: "sd-ui deck-foot" }, [element("div", { class: "deck-nav" }, [back, previous]), element("div", { class: "deck-tape", role: "group", "aria-label": "Slides" }, marks), side]));
  document.querySelector(".topbar .actions")?.prepend(count, magnifier, fullScreen);
  const chips = deck.querySelector(".deck-chips");
  if (chips) {
    document.querySelector(".topbar .meta")?.after(chips);
    for (const chip of chips.querySelectorAll("[data-status]")) chip.addEventListener("click", () => toggleStatus(chip));
  }
  const home = document.querySelector(".topbar .meta");
  if (home) {
    home.classList.add("deck-home");
    home.addEventListener("click", () => show(main.find(included) ?? main[0]));
  }
  const jumps = deck.querySelector(".deck-jumps");
  if (jumps) {
    document.querySelector(".topbar .actions")?.prepend(jumps);
    for (const jump of jumps.querySelectorAll("[data-goto]")) jump.addEventListener("click", () => show(current.id === jump.dataset.goto ? parentOf(current) : byId(jump.dataset.goto)));
  }

  function show(slide) {
    if (!slide || slide === current || !included(slide)) return;
    current = slide;
    slides.forEach((other) => (other.hidden = other !== slide));
    closeMenus();
    design.scrollTop = 0;
    history.replaceState(null, "", `#${slide.id}`);
    notesUi?.follow(slide);
    paint();
    playOnly(slide);
  }

  function paint() {
    const active = parentOf(current);
    marks.forEach((mark, index) => {
      mark.hidden = !included(main[index]);
      if (main[index] === active) mark.setAttribute("aria-current", "step");
      else mark.removeAttribute("aria-current");
    });
    const siblings = row(current);
    const position = siblings.indexOf(current);
    previous.disabled = siblings.length < 2;
    next.disabled = siblings.length < 2;
    back.hidden = !current.dataset.detail;
    jumps?.querySelectorAll("[data-goto]").forEach((jump) => jump.setAttribute("aria-pressed", String(jump.dataset.goto === current.id)));
    count.textContent = `${position + 1} / ${siblings.length}`;
    fitOnce(current);
  }

  function fitOnce(slide) {
    if (fitted.has(slide)) return;
    fitted.add(slide);
    fitSlide(slide);
  }

  function toggleStatus(chip) {
    const on = chip.getAttribute("aria-pressed") !== "true";
    chip.setAttribute("aria-pressed", String(on));
    if (on) excluded.delete(chip.dataset.status);
    else excluded.add(chip.dataset.status);
    for (const group of deck.querySelectorAll("[data-group]")) group.classList.toggle("excluded", excluded.has(group.dataset.group));
    for (const row of deck.querySelectorAll("[data-row-status]")) row.classList.toggle("excluded", excluded.has(row.dataset.rowStatus));
    if (included(current)) paint();
    else show(main[0]);
  }

  deck.addEventListener("click", (event) => {
    const target = event.target.closest("[data-goto]");
    if (target && !event.target.closest("a, button:not([data-goto]), video")) show(byId(target.dataset.goto));
  });
  function toggleGroup(head) {
    const open = !head.parentElement.classList.toggle("collapsed");
    head.setAttribute("aria-expanded", String(open));
  }

  deck.addEventListener("click", (event) => {
    const head = event.target.closest(".board-group > h2[aria-expanded]");
    if (head) toggleGroup(head);
  });
  deck.addEventListener("keydown", (event) => {
    if ((event.key !== "Enter" && event.key !== " ") || !event.target.matches(".board-group > h2[aria-expanded]")) return;
    event.preventDefault();
    toggleGroup(event.target);
  });
  deck.addEventListener("click", (event) => {
    const option = event.target.closest("[data-layout-option]");
    const view = option?.closest("[data-layout]");
    if (!view) return;
    view.dataset.layout = option.dataset.layoutOption;
    for (const other of view.querySelectorAll("[data-layout-option]")) other.setAttribute("aria-pressed", String(other === option));
  });
  addEventListener("hashchange", () => show(byId(location.hash.slice(1))));
  addEventListener("resize", () => {
    setDeckZoom();
    fitted.clear();
    fitOnce(current);
  });
  document.addEventListener("keydown", (event) => {
    if (state.viewer || state.media || event.metaKey || event.ctrlKey || event.altKey || keyBelongsToTarget(event)) return;
    if (DECK_NEXT.has(event.key)) step(1);
    else if (DECK_PREVIOUS.has(event.key)) step(-1);
    else if (event.key === "Home") show(row(current)[0]);
    else if (event.key === "End") show(row(current).at(-1));
    else if (event.key === "Escape" && current.dataset.detail) show(parentOf(current));
    else if (event.key === "f" || event.key === "F") toggleFullScreen();
    else if (event.key === "l" || event.key === "L") current.querySelector(".deck-links .menu-trigger")?.click();
    else if (event.key === "e" || event.key === "E") {
      const media = firstShown(current, MEDIA_SELECTOR);
      if (media) openMedia(media);
      else openProof(current.querySelector(".proof-thumb"));
    } else if ((event.key === "n" || event.key === "N") && notesUi) notesUi.toggle();
    else return;
    event.preventDefault();
  });

  setDeckZoom();
  deck.classList.add("ready");
  show(byId(location.hash.slice(1)) ?? main[0]);
}

function onKeyDown(event) {
  const typing = event.target.closest?.("textarea, input, [contenteditable]");
  if (event.key === "Escape" && state.media) return closeMedia();
  if (state.media && MEDIA_STEPS[event.key]) {
    event.preventDefault();
    return stepMedia(MEDIA_STEPS[event.key]);
  }
  if (event.key === "Escape" && state.viewer) return closeViewer();
  if (typing || event.metaKey || event.ctrlKey || event.altKey) return;
  if (!state.viewer) return;
  const center = [innerWidth / 2, innerHeight / 2];
  if (event.key === "+" || event.key === "=") zoomAt(1.25, ...center);
  if (event.key === "-") zoomAt(1 / 1.25, ...center);
  if (event.key === "0") fitViewer();
  if (event.key === "1") fitViewer(true);
}

const currentTheme = () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");
const otherTheme = () => (currentTheme() === "dark" ? "light" : "dark");

function paintThemeButton(button) {
  const label = `Switch to ${otherTheme()} theme`;
  button.innerHTML = icon(otherTheme() === "dark" ? MOON : SUN);
  button.setAttribute("aria-label", label);
  button.dataset.tip = label;
}

function rememberTheme(theme) {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {}
}

function toggleTheme(event) {
  const theme = otherTheme();
  document.documentElement.dataset.theme = theme;
  rememberTheme(theme);
  paintThemeButton(event.currentTarget);
  drawDiagrams();
}

function addThemeToggle() {
  if (document.documentElement.dataset.themeOnly) return;
  const button = element("button", { class: "bar-button", type: "button", onclick: toggleTheme });
  paintThemeButton(button);
  document.querySelector(".topbar .actions")?.append(button);
}

function bindUi() {
  addThemeToggle();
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
  foldDecisionDetails();
  enhanceMedia();
  bindPageFrames();
  bindTabs();
  bindFilters();
  bindMenus();
  bindProofStrips();
  bootDeck();
  bindUi();
  await renderDiagrams();
}

boot();
