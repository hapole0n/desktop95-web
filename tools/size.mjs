// Size of the files that a visitor loads: as they are and packed by gzip, which every server does.
// node tools/size.mjs            table
// node tools/size.mjs --check    fails when a file is larger than its budget
// node tools/size.mjs --json     the same for programs
import { readFileSync, readdirSync } from "node:fs";
import { gzipSync } from "node:zlib";

const root = new URL("..", import.meta.url);
/** Budget in bytes after gzip. */
const BUDGET = { "desktop95.css": 10_240, "desktop95.js": 18_432, "desktop95-pixel.css": 1_024 };

export const sizes = () => {
  const one = (file, budget) => { const b = readFileSync(new URL(file, root)); return { file, bytes: b.length, gzip: gzipSync(b, { level: 9 }).length, budget }; };
  const rows = Object.entries(BUDGET).map(([f, b]) => one(f, b)), fonts = readdirSync(new URL("fonts/", root)).filter((f) => f.endsWith(".woff2")).map((f) => one(`fonts/${f}`));
  return { rows, fonts: { files: fonts.length, bytes: fonts.reduce((s, f) => s + f.bytes, 0) } };
};

const { rows, fonts } = sizes();
if (process.argv.includes("--json")) console.log(JSON.stringify({ rows, fonts }, null, 1));
else {
  for (const r of rows) console.log(r.file.padEnd(22), `${(r.bytes / 1024).toFixed(1)} KB`.padStart(9), `gzip ${(r.gzip / 1024).toFixed(1)} KB`.padStart(14), `budget ${(r.budget / 1024).toFixed(1)} KB`.padStart(16));
  console.log("pixel letters".padEnd(22), `${(fonts.bytes / 1024).toFixed(1)} KB`.padStart(9), `in ${fonts.files} files, a page loads only those it uses`);
}
const fat = rows.filter((r) => r.gzip > r.budget);
if (process.argv.includes("--check") && fat.length) { console.error(`over the budget: ${fat.map((r) => r.file).join(", ")}`); process.exitCode = 1; }
