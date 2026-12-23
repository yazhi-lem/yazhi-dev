/** The shell's Clear palette: complete, and readable.
 *
 *  shell.css and ui.css read `--clear-*`. CSS says nothing when a name is
 *  unset; the button just has no background. So check that every name read is
 *  set, that every theme `themeFor` can return exists, and that text meets
 *  WCAG AA (4.5:1) on each ground it sits on, day and night. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const shell = read("packages/bubble/styles/shell.css");
const ui = read("packages/bubble/src/ui/ui.css");
const frame = read("packages/workspace/src/ShellFrame.tsx");

const PAIR = /(--clear-[a-z-]+):\s*light-dark\((#[0-9a-f]{6}),\s*(#[0-9a-f]{6})\)/g;
const pairs = (body) => Object.fromEntries([...body.matchAll(PAIR)].map(([, n, day, night]) => [n, { day, night }]));

const base = pairs(shell.match(/\.app-root \{([^}]*--clear-surface:[^}]*)\}/)[1]);
const themes = { mint: base };
for (const [, name, body] of shell.matchAll(/\.app-root\[data-clear="(\w+)"\] \{([^}]*)\}/g)) {
  themes[name] = { ...base, ...pairs(body) };
}

const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

test("every --clear-* name the styles read is set", () => {
  const used = new Set([...`${shell}${ui}`.matchAll(/var\((--clear-[a-z-]+)/g)].map((m) => m[1]));
  assert.ok(used.size > 0);
  assert.deepEqual([...used].filter((name) => !base[name]), []);
});

test("every theme an app can open in is defined", () => {
  const body = frame.match(/function themeFor[\s\S]*?\n\}/)[0];
  const returned = new Set([...body.matchAll(/return "(\w+)"/g)].map((m) => m[1]));
  assert.ok(returned.size > 1);
  assert.deepEqual([...returned].filter((name) => !themes[name]), []);
});

const TEXT = [
  ["ink", ["surface", "panel", "tint", "tint-strong"]],
  ["ink-muted", ["surface", "panel", "tint"]],
  ["state", ["surface", "panel", "tint"]],
  ["panel", ["state", "go", "stop"]],
  ["go-ink", ["go-soft"]],
  ["stop-ink", ["stop-soft"]],
];
for (const [name, theme] of Object.entries(themes)) {
  for (const look of ["day", "night"]) {
    test(`${name}, ${look}: text is readable on every ground`, () => {
      for (const [text, grounds] of TEXT) {
        for (const ground of grounds) {
          const ratio = contrast(theme[`--clear-${text}`][look], theme[`--clear-${ground}`][look]);
          assert.ok(ratio >= 4.5, `${text} on ${ground} is ${ratio.toFixed(2)}:1`);
        }
      }
    });
  }
}
