// Contrast of every pair of colours in every scheme, computed from desktop95.css by the formula of WCAG 2.
// node tools/contrast.mjs            table for people
// node tools/contrast.mjs --json     the same for programs
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

/** Text, background, where it is seen, the contrast that WCAG 2 asks for at level AA. Of two colours the stronger one counts: an edge has a light and a dark line. */
export const PAIRS = [
  ["ink", "face", "text on windows and buttons", 4.5],
  ["dim", "face", "secondary text", 4.5],
  ["link", "face", "links in a window", 4.5],
  ["paper-ink", "paper", "text on paper", 4.5],
  ["link", "paper", "links on paper", 4.5],
  ["title-ink", "title", "title of the active window", 4.5],
  ["idle-ink", "idle", "title of the other windows", 4.5],
  ["mark-ink", "mark", "chosen line, open menu", 4.5],
  ["desk-ink", "desk", "names of the shortcuts", 4.5],
  ["tip-ink", "tip", "tooltip", 4.5],
  ["dark hilight", "face", "edge of buttons and fields", 3],
];

const light = (c) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const luminance = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => light(parseInt(hex.slice(i, i + 2), 16))); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

/** { classic: { face: "#c0c0c0", ... }, ... }. "system" is the block for people whose system is dark. */
export function schemes(css) {
  const read = (block) => Object.fromEntries([...block.matchAll(/--d95-([\w-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]));
  const base = read(css.match(/\.d95 \{([^}]+)\}/)[1]), all = { classic: base };
  for (const m of css.matchAll(/\.d95\[data-scheme="(\w+)"\] \{([^}]+)\}/g)) if (/#/.test(m[2])) all[m[1]] = { ...base, ...read(m[2]) };
  all.system = { ...base, ...read(css.match(/prefers-color-scheme: dark\)[^{]*\{[^{]*\{([^}]+)\}/)[1]) };
  return all;
}

export function table(css) {
  return Object.entries(schemes(css)).map(([scheme, c]) => ({ scheme, pairs: PAIRS.map(([a, b, where, need]) => ({ text: a, on: b, where, need, contrast: Math.floor(Math.max(...a.split(" ").map((x) => contrast(c[x], c[b]))) * 100) / 100 })) }));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const all = table(readFileSync(new URL("../desktop95.css", import.meta.url), "utf8"));
  if (process.argv.includes("--json")) console.log(JSON.stringify(all, null, 1));
  else {
    console.log("".padEnd(36), ...all.map((s) => s.scheme.padStart(8)), "  needed");
    PAIRS.forEach(([, , where, need], i) => console.log(where.padEnd(36), ...all.map((s) => s.pairs[i].contrast.toFixed(2).padStart(8)), String(need).padStart(8)));
  }
  const low = all.flatMap((s) => s.pairs.filter((p) => p.contrast < p.need).map((p) => `${s.scheme}: ${p.where} ${p.contrast}`));
  if (low.length) { console.error(`too low:\n${low.join("\n")}`); process.exitCode = 1; }
}
