// Numbers of the README: size, contrast, time. Writes results.json. node tools/measure.mjs
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { table } from "./contrast.mjs";
import { serve } from "./serve.mjs";

const here = (f) => fileURLToPath(new URL(`../${f}`, import.meta.url)), json = (tool) => JSON.parse(execFileSync("node", [here(`tools/${tool}`), "--json"], { encoding: "utf8" }));
const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)], round = (v, d = 1) => Math.round(v * 10 ** d) / 10 ** d;

/** A page with n windows. The clock runs from the moment the HTML is there until every window is ready and laid out. */
const PAGE = (mode, n) => `<!doctype html><html lang="en" class="d95"><title>t</title><link rel="icon" href="data:,"><link rel="stylesheet" href="/desktop95.css">
  <script>document.addEventListener("DOMContentLoaded", () => { window.t0 = performance.now(); }); document.addEventListener("d95:ready", () => { document.body.offsetHeight; window.t1 = performance.now(); });</script>
  <script defer src="/desktop95.js"></script><body class="${mode}">
  ${Array.from({ length: n }, (_, i) => `<section class="d95-window" id="w${i}"><h2>window ${i}</h2><p>Some text and a <a href="#w0">link</a>.</p><button>OK</button></section>`).join("")}`;

/** A line in the pixel letters on an ordinary screen and on five screens of phones: its length in pixels of the desktop as the browser lays it out, and with text-rendering: geometricPrecision. */
const LINE = "a ray starts in the camera and goes through that pixel into the";
const length = ([line, zoom]) => document.fonts.load('12px "Okna Sans"').then(() => {
  const box = document.body.appendChild(document.createElement("span"));
  box.textContent = line;
  const long = (mode) => { box.style.cssText = `position: fixed; white-space: nowrap; font: 12px/15px "Okna Sans"; zoom: ${zoom}; text-rendering: ${mode}`; return Math.round((box.getBoundingClientRect().width / zoom) * 10) / 10; };
  return { auto: long("auto"), geometric: long("geometricPrecision") };
});

const server = await serve(), browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, ignoreDefaultArgs: ["--hide-scrollbars"] }), time = [];
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const pages = [["d95-desktop", 1], ["d95-desktop", 10], ["d95-desktop", 50], ["d95-page", 10], ["d95-page", 50]].map(([mode, n]) => ({ mode, n, ms: [] }));
  for (let turn = 0; turn < 3; turn++) for (const { mode, n, ms } of pages) { // three rounds of seven loads, so that a busy moment of the computer does not fall on one page only
    await page.route("**/speed.html", (r) => r.fulfill({ contentType: "text/html", body: PAGE(mode, n) }));
    for (let i = 0; i < 7; i++) {
      await page.goto(`${server.url}speed.html`);
      await page.waitForFunction(() => window.t1);
      ms.push(await page.evaluate(() => window.t1 - window.t0));
    }
    await page.unroute("**/speed.html");
  }
  for (const { mode, n, ms } of pages) time.push({ mode: mode.slice(4), windows: n, ms: round(median(ms)) });
  await page.goto(`${server.url}index.html`);
  await page.waitForSelector("[data-ready]");
  const open = await page.evaluate(() => { // closed and opened again, with the layout
    const w = Desktop95.desks[0].find("lists"), ms = [];
    for (let i = 0; i < 40; i++) { w.close(); const t = performance.now(); w.open(); w.node.offsetHeight; ms.push(performance.now() - t); }
    return ms;
  });
  const letters = [];
  for (const [screen, zoom] of [[1, 1], [2, 1.5], [2.625, 1.52381], [2.75, 1.45455], [3, 1.33334], [3.5, 1.42858]]) {
    const context = await browser.newContext({ deviceScaleFactor: screen }), other = await context.newPage();
    await other.goto(`${server.url}index.html`);
    letters.push({ screen, zoom, ...(await other.evaluate(length, [LINE, zoom])) });
    await context.close();
  }
  const size = json("size.mjs"), contrast = table(readFileSync(here("desktop95.css"), "utf8"));
  const texts = contrast.flatMap((s) => s.pairs.filter((p) => p.need === 4.5).map((p) => ({ scheme: s.scheme, where: p.where, contrast: p.contrast }))).sort((a, b) => a.contrast - b.contrast);
  const result = {
    size: { css_gzip: size.rows[0].gzip, js_gzip: size.rows[1].gzip, css: size.rows[0].bytes, js: size.rows[1].bytes, letters: size.fonts },
    lines_of_the_first_page: readFileSync(here("hello.html"), "utf8").trimEnd().split("\n").length,
    contrast: { lowest_text: texts[0], table: contrast },
    line_in_pixel_letters: letters,
    time: { browser: `Chromium ${browser.version()}`, cores: availableParallelism(), note: "median of 21 loads in three rounds, on a shared computer", ready: time, open_a_window_ms: round(median(open), 2) },
  };
  writeFileSync(here("results.json"), `${JSON.stringify(result, null, 1)}\n`);
  console.log(JSON.stringify({ ...result, contrast: result.contrast.lowest_text }, null, 1));
} finally { await browser.close(); server.close(); }
