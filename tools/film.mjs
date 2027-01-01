// Films and pictures of the README, taken from the real pages.
// node tools/film.mjs shoot NAME FOLDER          frames of one film as PNG files, NAME: banner, page, keyboard
// node tools/film.mjs encode NAME FOLDER [PART]  docs/assets/NAME.avif, NAME.webp and FOLDER/NAME.mp4 from the frames, PART: avif, mp4, webp
// node tools/film.mjs stills                     docs/assets/*.webp: parts, schemes, phones
//
// The page is not filmed while it runs. Its clock stands still, every frame moves it on by 1/25 of a second: timers, animations and
// films inside the page. Then a picture is taken, however long that lasts. So a slow computer gives the same film as a fast one.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { serve } from "./serve.mjs";

const ASSETS = fileURLToPath(new URL("../docs/assets/", import.meta.url)), FPS = 25;
const ARROW = '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="19" shape-rendering="crispEdges"><path d="M0 0h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1H7v2h1v2h1v2H6v-2H5v-2H4v-1H3v1H2v1H1v1H0z"/><path fill="#fff" d="M1 2h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1H6v3h1v2h1v2H7v-2H6v-2H5v-2H4v1H3v1H2v1H1z"/></svg>';

/** What the page gets before its own scripts: a player that is moved by hand, and a cursor that can be seen. */
const before = () => {
  const playing = new Set();
  HTMLMediaElement.prototype.play = function () { playing.add(this); this.dispatchEvent(new Event("play")); return Promise.resolve(); };
  HTMLMediaElement.prototype.pause = function () { if (playing.delete(this)) this.dispatchEvent(new Event("pause")); };
  Object.defineProperty(HTMLMediaElement.prototype, "paused", { get() { return !playing.has(this); } });
  window.stage = {
    async step(ms) {
      for (const a of document.getAnimations()) {
        const end = a.effect.getComputedTiming().endTime, now = (a.currentTime ?? 0) + ms;
        a.pause();
        if (now >= end) a.finish(); else a.currentTime = now;
      }
      for (const v of playing) {
        if (!v.duration || !v.checkVisibility()) continue;
        const seen = new Promise((r) => { v.addEventListener("seeked", r, { once: true }); });
        v.currentTime = (v.currentTime + ms / 1000) % v.duration;
        await seen;
      }
    },
  };
};

class Stage {
  constructor(page, folder) { Object.assign(this, { page, folder, n: 0, x: 0, y: 0 }); }

  /** One frame, or as many as fit into some seconds. */
  async wait(seconds = 1 / FPS) {
    for (let i = 0; i < Math.max(1, Math.round(seconds * FPS)); i++) {
      await this.page.clock.runFor(1000 / FPS);
      await this.page.evaluate((ms) => window.stage.step(ms), 1000 / FPS);
      const file = join(this.folder, `${String(this.n++).padStart(4, "0")}.png`);
      if (existsSync(file)) continue; // after an interruption only the missing frames are taken
      await this.page.screenshot({ path: `${file}.part`, type: "png" });
      renameSync(`${file}.part`, file);
    }
  }

  async hand(x, y) { // the cursor belongs to the page, the mouse of the browser goes with it
    Object.assign(this, { x, y });
    await this.page.evaluate(([a, b, art]) => {
      const top = document.querySelector("dialog[open]") ?? document.body, c = document.getElementById("hand") ?? Object.assign(new Image(), { id: "hand", src: `data:image/svg+xml,${encodeURIComponent(art)}`, alt: "" });
      if (c.parentElement !== top) top.append(c);
      const r = top.tagName === "DIALOG" ? top.getBoundingClientRect() : { left: 0, top: 0 };
      Object.assign(c.style, { position: r.left || r.top ? "absolute" : "fixed", left: `${Math.round(a - r.left)}px`, top: `${Math.round(b - r.top)}px`, zIndex: 2147483647, pointerEvents: "none" });
    }, [x, y, ARROW]);
    await this.page.mouse.move(x, y);
  }

  async go(x, y, seconds = 0.45) {
    const [a, b] = [this.x, this.y], n = Math.max(2, Math.round(seconds * FPS));
    for (let i = 1; i <= n; i++) {
      const t = i / n, s = t * t * (3 - 2 * t); // begins and ends slowly
      await this.hand(a + (x - a) * s, b + (y - b) * s);
      await this.wait();
    }
  }

  async at(css, [px, py] = [0.5, 0.5]) { const b = await this.page.locator(css).first().boundingBox(); return [Math.round(b.x + b.width * px), Math.round(b.y + b.height * py)]; }
  async click(css, where, seconds) { await this.go(...(await this.at(css, where)), seconds); await this.page.mouse.down(); await this.wait(0.12); await this.page.mouse.up(); await this.wait(0.12); }
  async drag(css, where, dx, dy, seconds) { await this.go(...(await this.at(css, where))); await this.page.mouse.down(); await this.go(this.x + dx, this.y + dy, seconds); await this.page.mouse.up(); await this.wait(0.1); }

  /** A key, written on a cap beside the shortcuts, so that everybody sees what is pressed. */
  async press(key, seconds = 0.45) {
    const name = { ArrowDown: "↓", ArrowUp: "↑", ArrowLeft: "←", ArrowRight: "→", Escape: "Esc", " ": "Space" }[key] ?? key.replace("Shift+", "Shift ");
    await this.page.evaluate((t) => { let c = document.getElementById("cap"); if (!c) { c = document.createElement("kbd"); c.id = "cap"; Object.assign(c.style, { position: "fixed", left: "88px", top: "300px", minWidth: "60px", textAlign: "center", zIndex: 2147483647, font: '700 22px/26px "Okna Head", sans-serif', padding: "8px 16px 10px" }); } (document.querySelector("dialog[open]") ?? document.body).append(c); c.textContent = t; c.style.boxShadow = "var(--d95-pressed)"; }, name);
    await this.wait(0.08);
    await this.page.keyboard.press(key);
    await this.wait(0.12);
    await this.page.evaluate(() => { const c = document.getElementById("cap"); if (c) c.style.boxShadow = ""; });
    await this.wait(Math.max(0.04, seconds - 0.2));
  }
}

const place = (page, all) => page.evaluate((a) => { for (const [id, box] of Object.entries(a)) { const w = Desktop95.desks[0].find(id); w.placed = true; w.place(box); } }, all);
const reset = (page) => page.evaluate(() => { for (const w of [...Desktop95.desks[0].wins]) if (w.state !== "closed") w.close(); document.activeElement?.blur(); });

const FILMS = {
  banner: {
    file: "index.html", size: [840, 440],
    async play(s) {
      const { page } = s;
      await reset(page);
      await place(page, { welcome: { x: 176, y: 14, w: 330 }, film: { x: 452, y: 70, w: 372 }, controls: { x: 186, y: 30, w: 560 }, colours: { x: 250, y: 60, w: 400 } });
      await page.evaluate(() => { Desktop95.desks[0].find("welcome").open({ calm: true }); });
      await s.hand(420, 300);
      await s.wait(0.6);
      await s.click('.d95-icons a[href="#film"] img');
      await s.wait(1.3);
      await s.drag("#film .d95-title h2", [0.3, 0.5], -62, 44, 0.7);
      await s.wait(0.3);
      await s.click(".d95-go", undefined, 0.6);
      await s.wait(0.2);
      await s.click(".d95-start > li:first-child > button", [0.6, 0.5], 0.35);
      await s.wait(0.25);
      await s.click('.d95-start a[href="#controls"]', [0.6, 0.5], 0.3);
      await s.wait(0.9);
      await s.click('#controls input[type="radio"] >> nth=1', undefined, 0.5);
      await s.click('#controls input[type="checkbox"]', undefined, 0.25);
      await s.drag('#controls input[type="range"]', [0.58, 0.5], 34, 0, 0.5);
      await s.wait(0.2);
      await s.click('.d95-icons a[href="#colours"] img', undefined, 0.6);
      await s.wait(0.5);
      for (const [n, t] of [[3, 0.45], [4, 0.3], [5, 0.3], [6, 0.35]]) { await s.click(`#schemes button:nth-child(${n})`, undefined, t); await s.wait(0.55); }
      await s.click("#schemes button:nth-child(2)", undefined, 0.4);
      await s.wait(0.3);
      for (const id of ["colours", "controls", "film"]) { await s.click(`#${id}-close`, undefined, 0.35); await s.wait(0.1); }
      await s.go(420, 300, 0.5);
      await s.wait(0.4);
    },
  },
  page: {
    file: "examples/page.html", size: [840, 520],
    async play(s) {
      const { page } = s;
      const scroll = async (to, seconds) => { const from = await page.evaluate(() => scrollY), n = Math.round(seconds * FPS); for (let i = 1; i <= n; i++) { const t = i / n, y = from + (to - from) * t * t * (3 - 2 * t); await page.evaluate((v) => scrollTo({ top: v, behavior: "instant" }), y); await s.wait(); } };
      const top = (id) => page.evaluate((i) => Math.max(0, document.getElementById(i).getBoundingClientRect().top + scrollY - 12), id);
      const glide = async (id, seconds) => scroll(await top(id), seconds);
      await page.addStyleTag({ content: "html { scroll-behavior: auto !important; }" });
      await page.evaluate(() => document.addEventListener("click", (e) => { if (e.target.closest(".d95-taskbar a[href^='#']")) e.preventDefault(); }, true)); // the way there is drawn frame by frame
      await s.hand(560, 330);
      await s.wait(0.8);
      await glide("film", 1.1);
      await s.wait(1.2);
      await s.click("#film-maximize", undefined, 0.5);
      await s.wait(1.1);
      await s.click("#film-maximize", undefined, 0.2);
      await s.wait(0.3);
      await glide("photos", 0.8);
      await s.click("#photos .d95-photos li:nth-child(3) a", undefined, 0.5);
      await s.wait(0.7);
      await s.click('dialog [data-do="next"]', undefined, 0.45);
      await s.wait(0.6);
      await s.click('dialog [data-do="close"]', undefined, 0.45);
      await s.wait(0.2);
      await s.click("#photos-minimize", undefined, 0.5);
      await s.wait(0.4);
      await s.click(".d95-go", undefined, 0.6);
      await s.wait(0.3);
      await s.click('.d95-start a[href="#numbers"]', [0.5, 0.5], 0.4);
      await glide("numbers", 0.8);
      await s.wait(0.8);
      await s.click('.d95-tasks a[href="#top"]', undefined, 0.5);
      await glide("top", 1);
      await s.wait(0.2);
    },
  },
  keyboard: {
    file: "index.html", size: [840, 440],
    async play(s) {
      const { page } = s;
      await reset(page);
      await place(page, { menus: { x: 172, y: 34, w: 390, h: 270 }, tabs: { x: 236, y: 118, w: 580 } });
      await page.evaluate(() => { Desktop95.desks[0].find("tabs").open({ calm: true }); });
      await s.wait(0.6);
      const all = async (keys, seconds) => { for (const k of keys) await s.press(k, seconds); };
      await page.evaluate(() => { const start = document.createElement("span"); start.tabIndex = -1; document.body.prepend(start); start.focus(); start.remove(); }); // Tab begins at the first shortcut
      await all(["Tab", "ArrowDown", "ArrowDown", "Enter"], 0.42); // a shortcut opens a window
      await s.wait(0.3);
      await all(["Tab", "Enter", "m", "Enter"], 0.42); // the menu of the window: Move
      await all(["ArrowRight", "ArrowRight", "ArrowRight", "ArrowDown", "Enter"], 0.26);
      await all(["Tab", "Tab", "Tab", "Tab", "Tab"], 0.22);
      await all(["ArrowRight", "ArrowDown", "ArrowDown", "ArrowRight", "ArrowDown", "Enter"], 0.42); // the menu bar: larger letters
      await s.wait(0.5);
      await s.press("F6", 1); // the other window
      await all(["Tab", "Tab", "Tab", "Tab", "Tab", "Tab"], 0.22);
      await all(["ArrowRight", "ArrowRight", "ArrowRight"], 0.5);
      await s.wait(0.6);
    },
  },
};

async function open(browser, base, file, [width, height], more = {}) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, locale: "en-US", ...more }), page = await context.newPage();
  await page.addInitScript(before);
  await page.clock.install({ time: new Date("1995-08-14T12:33:20") });
  await page.goto(base + file);
  await page.waitForSelector("[data-ready]");
  await page.evaluate(() => Promise.all([...document.querySelectorAll("video")].map((v) => v.duration || new Promise((r) => { v.preload = "auto"; v.addEventListener("loadeddata", r, { once: true }); v.load(); })))); // with preload="none" a film has no length and would stand still
  await page.clock.pauseAt(new Date("1995-08-14T12:33:40")); // from now on time passes only in steps
  await page.evaluate(async () => { document.documentElement.dataset.scheme = "classic"; await document.fonts.ready; await Promise.all([...document.images].filter((i) => i.loading !== "lazy").map((i) => i.decode().catch(() => {}))); });
  return { context, page };
}

async function shoot(name, folder) {
  mkdirSync(folder, { recursive: true });
  const film = FILMS[name], server = await serve(), browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, ignoreDefaultArgs: ["--hide-scrollbars"] });
  try {
    const { page } = await open(browser, server.url, film.file, film.size);
    page.on("pageerror", (e) => { console.error(e.message); process.exitCode = 1; });
    const s = new Stage(page, folder);
    await film.play(s);
    for (const f of readdirSync(folder)) if (/^\d+\.png$/.test(f) && +f.slice(0, 4) >= s.n) rmSync(join(folder, f)); // left over from a longer version
    writeFileSync(join(folder, "done.txt"), `${s.n} frames\n`);
    console.log(name, s.n, "frames", (s.n / FPS).toFixed(1), "s");
  } finally { await browser.close(); server.close(); }
}

const run = (...a) => execFileSync(a[0], a.slice(1), { stdio: ["ignore", "ignore", "inherit"] });
/** Every pixel of the desktop is 2 x 2 pixels of the film, so 4:2:0 loses no colour when four pixels are averaged. The tags say which colours these are, without them they shift. */
const COLOUR = "scale=in_range=pc:out_range=tv:out_color_matrix=bt709:flags=area+accurate_rnd+full_chroma_int,format=yuv420p,setparams=range=tv:color_primaries=bt709:color_trc=iec61966-2-1:colorspace=bt709";
function encode(name, folder, only, { crf = 34, slow = 4, quality = 62 } = {}) {
  const input = ["-framerate", String(FPS), "-i", join(folder, "%04d.png")], frames = readdirSync(folder).filter((f) => /^\d+\.png$/.test(f)).sort();
  if (!only || only === "avif") run("ffmpeg", "-v", "error", "-y", ...input, "-vf", COLOUR, "-c:v", "libsvtav1", "-preset", "6", "-crf", String(crf), "-g", String(FPS * 4), "-svtav1-params", "tune=0:scm=1", "-map_metadata", "-1", "-loop", "0", join(ASSETS, `${name}.avif`));
  if (!only || only === "mp4") run("ffmpeg", "-v", "error", "-y", ...input, "-vf", COLOUR, "-c:v", "libx264", "-preset", "slow", "-crf", "20", "-movflags", "+faststart", "-map_metadata", "-1", join(folder, `${name}.mp4`));
  const some = frames.filter((_, i) => i % slow === 0).map((f) => join(folder, f)); // for browsers without AVIF: fewer frames
  if (!only || only === "webp") run("img2webp", "-loop", "0", "-mixed", "-q", String(quality), "-m", "4", "-d", String((1000 / FPS) * slow), ...some, "-o", join(ASSETS, `${name}.webp`));
}

async function stills() {
  const server = await serve(), browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, ignoreDefaultArgs: ["--hide-scrollbars"] }), tmp = join(ASSETS, "tmp.png");
  const save = (name, ...a) => { run("cwebp", "-quiet", ...a, tmp, "-o", join(ASSETS, `${name}.webp`)); rmSync(tmp); };
  try {
    { // every group of parts, each as its own window
      const { page } = await open(browser, server.url, "index.html", [1000, 640]);
      for (const id of ["controls", "menus", "lists", "tabs", "colours", "photos"]) {
        await reset(page);
        await page.evaluate((i) => { Desktop95.open(i); if (i === "menus") { document.querySelector("#menus .d95-menubar button").click(); document.querySelectorAll("#menus .d95-menubar > li")[1].firstElementChild.click(); } }, id);
        await page.clock.runFor(1200);
        await page.waitForTimeout(250);
        await page.locator(`#${id}`).screenshot({ path: tmp });
        save(id, ...(id === "photos" ? ["-q", "86"] : ["-lossless", "-z", "9"]));
      }
    }
    { // two phones
      const { page, context } = await open(browser, server.url, "examples/page.html", [390, 700], { isMobile: true, hasTouch: true });
      await page.screenshot({ path: tmp }); save("phone-page", "-q", "88");
      await page.getByRole("button", { name: "Start" }).tap(); await page.waitForTimeout(2000); // the scroll bar of a phone fades away
      await page.screenshot({ path: tmp }); save("phone-start", "-q", "88");
      await context.close();
      const demo = (await open(browser, server.url, "index.html", [390, 700], { isMobile: true, hasTouch: true })).page;
      await demo.evaluate(() => { Desktop95.open("controls"); }); await demo.screenshot({ path: tmp }); save("phone-controls", "-lossless", "-z", "9");
    }
    console.log("stills are in docs/assets");
  } finally { await browser.close(); server.close(); }
}

const [what, name, folder, part] = process.argv.slice(2);
mkdirSync(ASSETS, { recursive: true });
if (what === "shoot" && FILMS[name] && folder) await shoot(name, folder);
else if (what === "encode" && FILMS[name] && folder) encode(name, folder, part);
else if (what === "stills") await stills();
else { console.error("node tools/film.mjs shoot banner|page|keyboard FOLDER, encode banner|page|keyboard FOLDER [avif|mp4|webp], stills"); process.exitCode = 1; }
