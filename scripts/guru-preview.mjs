#!/usr/bin/env node
/**
 * Local preview for the Guru design-system screens.
 *
 * The preview.html cards are written for the design-system viewer, which
 * injects the token stylesheet and bundle.css. Opened directly they render
 * unstyled. This server does the injecting on the fly, so the cards stay the
 * single source of truth and nothing in them has to change.
 *
 *   node scripts/guru-preview.mjs            → http://localhost:4321
 *   node scripts/guru-preview.mjs --port=5000
 *
 * Routes: / (gallery), /card/<Name>?theme=light|dark, /tokens.css,
 * /bundle.css, /fonts/<file>.
 */
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const DS = path.join(ROOT, "packages/bubble/design-system");
const COMP = path.join(DS, "components");

const portArg = process.argv.find((a) => a.startsWith("--port="));
const PORT = Number(process.env.PORT || (portArg ? portArg.split("=")[1] : 4321));

/* The order of the user's Guru brief, so the gallery reads like the flow. */
const ORDER = [
  "GuruHome",
  "GuruAnswer",
  "GuruNotInSources",
  "GuruAskTeacher",
  "GuruAddPage",
  "GuruBooks",
  "GuruBookChapter",
  "GuruReaderNight",
  "GuruQuizNight",
  "GuruQuizResult",
  "GuruGlossary",
  "GuruSettings",
  "GuruLanguages",
  "GuruThemeNight",
];

/* ---------------------------------------------------------------- tokens */

const tokens = JSON.parse(fs.readFileSync(path.join(DS, "tokens.json"), "utf8"));
const ref = (v) => (typeof v === "string" ? v.replace(/\{([a-z0-9-]+)\}/g, "var(--$1)") : v);
const px = (v) => (typeof v === "string" && /^\d+(\.\d+)?$/.test(v) ? v + "px" : v);

function tokenCss() {
  const out = [
    ":root { color-scheme: light dark; }",
    '[data-theme="light"] { color-scheme: light; }',
    '[data-theme="dark"] { color-scheme: dark; }',
    ":root, [data-theme], [data-tn] {",
  ];
  for (const t of tokens.color.tokens) {
    const v = t.value;
    if (typeof v === "string") out.push("  --" + t.name + ": " + ref(v) + ";");
    else if (v && typeof v === "object" && "light" in v && "dark" in v)
      out.push("  --" + t.name + ": light-dark(" + ref(v.light) + ", " + ref(v.dark) + ");");
    else if (v && typeof v === "object")
      out.push("  --" + t.name + ": " + ref(v.dark ?? Object.values(v)[0]) + ";");
  }
  for (const t of tokens.spacing.tokens) out.push("  --" + t.name + ": " + px(t.value) + ";");
  for (const t of tokens.radius.tokens) out.push("  --" + t.name + ": " + px(t.value) + ";");
  for (const t of tokens.size.tokens) out.push("  --" + t.name + ": " + px(t.value) + ";");
  for (const [k, v] of Object.entries(tokens.type.families)) out.push("  --font-" + k + ": " + v + ";");
  out.push("}");

  const faces = [
    ["Nunito", "Nunito-Regular.woff2", 400],
    ["Nunito", "Nunito-SemiBold.woff2", 600],
    ["Nunito", "Nunito-Bold.woff2", 700],
    ["Baloo Thambi 2", "BalooThambi2-Tamil-Regular.woff2", 400],
    ["Baloo Thambi 2", "BalooThambi2-Tamil-SemiBold.woff2", 600],
    ["IBM Plex Mono", "IBMPlexMono-Regular.woff2", 400],
    ["IBM Plex Mono", "IBMPlexMono-Medium.woff2", 500],
  ];
  for (const [family, file, weight] of faces) {
    out.push(
      '@font-face{font-family:"' + family + '";src:url("/fonts/' + file + '") format("woff2");' +
        "font-weight:" + weight + ';font-style:normal;font-display:swap}'
    );
  }
  return out.join("\n");
}

const TOKENS_CSS = tokenCss();
const BUNDLE_CSS = fs.readFileSync(path.join(COMP, "bundle.css"), "utf8");

/* ------------------------------------------------------------------ cards */

function readCard(name) {
  const file = path.join(COMP, name, "preview.html");
  if (!fs.existsSync(file)) return null;
  const html = fs.readFileSync(file, "utf8");
  const meta = html.match(/<!-- @dsCard group="([^"]+)" height=(\d+) width=(\d+) subtitle="([^"]+)" -->/);
  return {
    name,
    html,
    height: meta ? Number(meta[2]) : 900,
    width: meta ? Number(meta[3]) : 1200,
    subtitle: meta ? meta[4] : "",
  };
}

const CARDS = ORDER.map(readCard).filter(Boolean);

function cardPage(card, theme) {
  let html = card.html;
  html = html.replace('<meta charset="utf-8">', '<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">');
  html = html.replace("</head>", '<link rel="stylesheet" href="/tokens.css">\n<link rel="stylesheet" href="/bundle.css">\n</head>');
  if (theme === "light" || theme === "dark") {
    html = html.replace(/data-theme="(light|dark)"/, 'data-theme="' + theme + '"');
  }
  return html;
}

/* ---------------------------------------------------------------- gallery */

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

function gallery() {
  const sections = CARDS.map((c, i) => {
    const dark = /data-theme="dark"/.test(c.html);
    return [
      '<section class="card" id="' + c.name + '">',
      '  <header class="card__head">',
      '    <span class="card__n">' + String(i + 1).padStart(2, "0") + "</span>",
      '    <div class="card__text">',
      '      <h2>' + c.name + "</h2>",
      '      <p>' + esc(c.subtitle) + "</p>",
      "    </div>",
      '    <span class="tag ' + (dark ? "tag--dark" : "tag--light") + '">' + (dark ? "dark" : "light") + "</span>",
      '    <a class="card__raw" href="/card/' + c.name + '" target="_blank" rel="noreferrer">open raw ↗</a>',
      "  </header>",
      '  <div class="frame" data-w="' + c.width + '" data-h="' + c.height + '">',
      '    <iframe src="/card/' + c.name + '" title="' + c.name + '" loading="lazy" width="' + c.width + '" height="' + c.height + '"></iframe>',
      "  </div>",
      "</section>",
    ].join("\n");
  }).join("\n");

  return [
    "<!doctype html>",
    '<html lang="en"><head><meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    "<title>Guru · 14 screens</title>",
    "<style>",
    "  :root { color-scheme: light; --ink:#15301e; --dim:#45604f; --mint:#ddf2e0; --mint2:#b5e2bd; --ground:#f2faf3; --panel:#fff; }",
    "  * { box-sizing: border-box; }",
    "  body { margin:0; background:var(--ground); color:var(--ink); font:16px/1.5 system-ui, sans-serif; }",
    "  header.top { position:sticky; top:0; z-index:5; display:flex; flex-wrap:wrap; gap:16px; align-items:center;",
    "    padding:16px 24px; background:var(--panel); border-bottom:1px solid var(--mint2); }",
    "  header.top h1 { margin:0; font-size:20px; }",
    "  header.top p { margin:2px 0 0; color:var(--dim); font-size:13px; }",
    "  .spacer { flex:1; }",
    "  .group { display:flex; align-items:center; gap:8px; }",
    "  .group span { font-size:12px; color:var(--dim); text-transform:uppercase; letter-spacing:.08em; }",
    "  .seg { display:flex; gap:4px; padding:4px; background:var(--mint); border-radius:999px; }",
    "  .seg button { min-height:36px; padding:0 14px; border:0; border-radius:999px; background:transparent;",
    "    color:var(--ink); font:600 14px/1 system-ui, sans-serif; cursor:pointer; }",
    "  .seg button[aria-pressed='true'] { background:var(--panel); box-shadow:inset 0 0 0 2px #3a3a3a; }",
    "  main { max-width:1280px; margin:0 auto; padding:24px; display:flex; flex-direction:column; gap:32px; }",
    "  .card { background:var(--panel); border-radius:28px; padding:20px; box-shadow:0 4px 0 var(--mint2); }",
    "  .card__head { display:flex; align-items:center; gap:12px; margin-bottom:16px; flex-wrap:wrap; }",
    "  .card__n { display:grid; place-items:center; width:36px; height:36px; border-radius:50%;",
    "    background:var(--mint); font:800 13px/1 system-ui, sans-serif; }",
    "  .card__text { flex:1; min-width:220px; }",
    "  .card__text h2 { margin:0; font-size:17px; }",
    "  .card__text p { margin:2px 0 0; color:var(--dim); font-size:13px; }",
    "  .tag { padding:2px 10px; border-radius:999px; font:700 12px/1.6 system-ui, sans-serif; }",
    "  .tag--light { background:var(--mint); }",
    "  .tag--dark { background:#1c201d; color:#f4f2ea; }",
    "  .card__raw { color:var(--dim); font-size:12px; }",
    "  .frame { overflow:hidden; border-radius:16px; background:var(--ground); }",
    "  .frame iframe { display:block; border:0; transform-origin:top left; }",
    "  footer { max-width:1280px; margin:0 auto; padding:0 24px 48px; color:var(--dim); font-size:13px; }",
    "</style></head><body>",
    '<header class="top">',
    "  <div><h1>Guru · 14 screens</h1><p>Thiṇai screens · Guru — mint (Mullai), Tamil first</p></div>",
    '  <div class="spacer"></div>',
    '  <div class="group"><span>theme</span><div class="seg" id="theme">',
    '    <button data-v="keep" aria-pressed="true">As designed</button>',
    '    <button data-v="light" aria-pressed="false">Light</button>',
    '    <button data-v="dark" aria-pressed="false">Dark</button>',
    "  </div></div>",
    '  <div class="group"><span>width</span><div class="seg" id="width">',
    '    <button data-v="1200" aria-pressed="true">Desktop</button>',
    '    <button data-v="820" aria-pressed="false">Tablet</button>',
    '    <button data-v="420" aria-pressed="false">Phone</button>',
    "  </div></div>",
    "</header>",
    "<main>",
    sections,
    "</main>",
    "<footer>Each card is the real <code>preview.html</code>, with tokens and bundle.css injected by <code>scripts/guru-preview.mjs</code>. Narrow widths scroll inside the frame.</footer>",
    "<script>",
    "  var theme = 'keep', width = 0;",
    "  function fit(frame) {",
    "    var box = frame.parentElement;",
    "    var w = Number(frame.dataset.w), h = Number(frame.dataset.h);",
    "    var vw = width || w;",
    "    var vh = width ? Math.round(h * (w / width) * 1.02) : h;",
    "    var frameEl = frame.querySelector('iframe');",
    "    frameEl.width = vw; frameEl.height = vh;",
    "    var scale = Math.min(1, box.clientWidth / vw);",
    "    frameEl.style.transform = 'scale(' + scale + ')';",
    "    box.style.height = Math.ceil(vh * scale) + 'px';",
    "  }",
    "  function relayout() { document.querySelectorAll('.frame').forEach(fit); }",
    "  function reload() {",
    "    document.querySelectorAll('.frame iframe').forEach(function (f) {",
    "      var base = f.getAttribute('src').split('?')[0];",
    "      f.setAttribute('src', base + (theme === 'keep' ? '' : '?theme=' + theme));",
    "    });",
    "    relayout();",
    "  }",
    "  function seg(id, cb) {",
    "    var g = document.getElementById(id);",
    "    g.addEventListener('click', function (e) {",
    "      var b = e.target.closest('button'); if (!b) return;",
    "      g.querySelectorAll('button').forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });",
    "      cb(b.dataset.v);",
    "    });",
    "  }",
    "  seg('theme', function (v) { theme = v; reload(); });",
    "  seg('width', function (v) { width = v === '1200' ? 0 : Number(v); relayout(); });",
    "  addEventListener('resize', relayout);",
    "  addEventListener('load', relayout);",
    "  document.querySelectorAll('.frame iframe').forEach(function (f) { f.addEventListener('load', function () { fit(f.parentElement); }); });",
    "  relayout();",
    "</script>",
    "</body></html>",
  ].join("\n");
}

/* ----------------------------------------------------------------- server */

const FONTS = new Set(fs.readdirSync(path.join(DS, "fonts")));

const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  const send = (code, type, body) => {
    res.writeHead(code, { "content-type": type, "cache-control": "no-store" });
    res.end(body);
  };

  if (url.pathname === "/") return send(200, "text/html; charset=utf-8", gallery());
  if (url.pathname === "/tokens.css") return send(200, "text/css; charset=utf-8", TOKENS_CSS);
  if (url.pathname === "/bundle.css") return send(200, "text/css; charset=utf-8", BUNDLE_CSS);

  if (url.pathname.startsWith("/fonts/")) {
    const file = decodeURIComponent(url.pathname.slice("/fonts/".length));
    if (!FONTS.has(file)) return send(404, "text/plain", "not found");
    return send(200, "font/woff2", fs.readFileSync(path.join(DS, "fonts", file)));
  }

  if (url.pathname.startsWith("/card/")) {
    const name = decodeURIComponent(url.pathname.slice("/card/".length)).replace(/\/$/, "");
    const card = CARDS.find((c) => c.name === name);
    if (!card) return send(404, "text/plain", "unknown card");
    return send(200, "text/html; charset=utf-8", cardPage(card, url.searchParams.get("theme")));
  }

  if (url.pathname === "/favicon.ico") return send(204, "text/plain", "");
  return send(404, "text/plain", "not found");
});

server.listen(PORT, () => {
  console.log("Guru preview → http://localhost:" + PORT);
  console.log(CARDS.length + " cards: " + CARDS.map((c) => c.name).join(", "));
  console.log("Ctrl+C to stop.");
});
