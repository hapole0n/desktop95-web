// Wishes of the system: less motion, dark mode, high contrast. And what stands in the files.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { schemes, table } from "../tools/contrast.mjs";
import { box, expect, show, test } from "./kit.mjs";

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const WIN = `<ul class="d95-icons"><li><a href="#w">w</a></li></ul><section class="d95-window" id="w" data-closed data-w="300"><h2>w</h2><progress aria-label="wait"></progress><button>b</button><input aria-label="i"></section>`;
const flying = (page) => page.evaluate(() => { document.querySelector(".d95-icons a").click(); return document.querySelectorAll(".d95-fly").length; });

test("with less motion nothing flies, runs or scrolls smoothly", async ({ page }) => {
  await show(page, WIN);
  expect(await flying(page)).toBe(1);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await page.waitForSelector("[data-ready]");
  expect(await flying(page)).toBe(0);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  await page.goto("/examples/page.html");
  await page.locator("#film").scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  expect(await page.locator("video").evaluate((v) => v.paused)).toBe(true);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe("auto");
});

test("dark mode is followed, unless the page chooses", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await show(page, WIN);
  const face = () => page.evaluate(() => getComputedStyle(document.querySelector(".d95")).getPropertyValue("--d95-face").trim());
  expect(await face()).toBe("#3b3e44");
  await page.evaluate(() => Desktop95.scheme("classic"));
  expect(await face()).toBe("#c0c0c0");
  await page.evaluate(() => Desktop95.scheme(""));
  expect(await face()).toBe("#3b3e44");
  await page.emulateMedia({ colorScheme: "light" });
  expect(await face()).toBe("#c0c0c0");
});

test("in high contrast the edges are lines", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await show(page, `${WIN.replace("data-closed", "")}<nav class="d95-taskbar"><ul class="d95-start"><li><button>more</button><ul id="sub"><li><a href="#w">w</a></li></ul></li></ul></nav>`);
  for (const css of ["#w", "#w button:not(.d95-title *)", "#w input", "#w progress", "#sub"]) expect(await page.locator(css).first().evaluate((n) => getComputedStyle(n).borderTopStyle)).toBe("solid");
  const bar = () => page.evaluate(() => getComputedStyle(document.documentElement, "::-webkit-scrollbar").width);
  expect(await bar()).toBe("auto"); // shadows and patterns disappear, so the scroll bars are those of the browser
  await page.emulateMedia({ forcedColors: "none" });
  expect(await bar()).toBe("16px");
});

test("in high contrast the marks in menus and trees, the chosen line and the progress bar can be seen", async ({ page }) => {
  await show(page, `<section class="d95-window" id="w"><h2>w</h2><ul class="d95-menubar" aria-label="m"><li><button>View</button><ul><li><button data-check="on">checked</button></li><li><button>more</button><ul><li><button>x</button></li></ul></li>
    <li><button disabled>off</button></li><li><a href="#w">link</a></li></ul></li></ul><progress value="1" max="2" aria-label="half"></progress><ul class="d95-tree"><li><details><summary>closed</summary><ul><li>y</li></ul></details></li></ul></section>`);
  /** The colours of a small area of the page. Only one: there is nothing to be seen. */
  const colours = async (css, place) => {
    const b = await page.locator(css).boundingBox(), png = await page.screenshot({ clip: place(b) });
    return page.evaluate(async (code) => { const i = new Image(); i.src = `data:image/png;base64,${code}`; await i.decode(); const c = new OffscreenCanvas(i.width, i.height).getContext("2d"); c.drawImage(i, 0, 0); return [...new Set(new Uint32Array(c.getImageData(0, 0, i.width, i.height).data.buffer))]; }, png.toString("base64"));
  };
  for (const colorScheme of ["light", "dark"]) {
    await page.emulateMedia({ forcedColors: "active", colorScheme });
    await page.locator(".d95-menubar > li > button").press("ArrowDown"); // the menu is open, its first item has the focus
    const middle = (b) => b.y + b.height / 2 - 4;
    expect(await colours('[data-check="on"]', (b) => ({ x: b.x + 8, y: middle(b), width: 7, height: 7 })), `${colorScheme}: check mark`).toHaveLength(2);
    expect(await colours('[aria-haspopup]:has(+ ul [role="menuitem"]):not(.d95-menubar > li > *)', (b) => ({ x: b.x + b.width - 12, y: middle(b), width: 4, height: 7 })), `${colorScheme}: arrow`).toHaveLength(2);
    const [on, off] = await page.evaluate(() => ['[data-check="on"]', '[aria-disabled="true"]'].map((c) => getComputedStyle(document.querySelector(c)).color));
    expect(off, `${colorScheme}: disabled`).not.toBe(on);
    const edge = (b) => ({ x: b.x + 3, y: middle(b), width: 3, height: 7 }); // left of the words and of the check mark
    for (const css of ['[data-check="on"]', '[role="menuitem"][href]']) { // a button and a link
      await page.locator(css).focus();
      expect(await colours(css, edge), `${colorScheme}: the line with the focus, ${css}`).not.toEqual(await colours('[aria-disabled="true"]', edge));
    }
    await page.keyboard.press("Escape");
    expect(await colours("summary", (b) => ({ x: b.x + 1, y: b.y + b.height / 2 - 3, width: 7, height: 6 })), `${colorScheme}: plus`).toHaveLength(2);
    expect(await colours("progress", (b) => ({ x: b.x + b.width / 2 - 4, y: b.y + 6, width: 8, height: 6 })), `${colorScheme}: the end of the progress bar`).toHaveLength(2);
  }
});

test("the button of a drop-down list has the colours of the scheme", async ({ page }) => {
  await show(page, `<select aria-label="s"><option>a</select>`, { mode: "plain" });
  for (const [scheme, face] of [["classic", "192, 192, 192"], ["forest", "196, 200, 184"], ["night", "59, 62, 68"]]) {
    await page.evaluate((s) => Desktop95.scheme(s), scheme);
    expect(await page.locator("select").evaluate((n) => getComputedStyle(n).backgroundImage), scheme).toContain(`rgb(${face})`);
  }
});

test("the light lines: a window has light grey outside and white inside, a button the other way round", async ({ page }) => {
  await show(page, WIN.replace("data-closed", ""));
  const light = (css) => page.locator(css).first().evaluate((n) => [...getComputedStyle(n).boxShadow.matchAll(/rgb\((\d+), \d+, \d+\) \d+px/g)].map((m) => +m[1])); // the two lines at the top and on the left
  expect(await light("#w")).toEqual([223, 255]);
  expect(await light("#w .d95-body button")).toEqual([255, 223]);
});

test("nothing outside of class d95 is touched", async ({ page }) => {
  await show(page, "", { mode: "plain" });
  await page.setContent(`<link rel="stylesheet" href="/desktop95.css"><button id="a">a</button><div class="d95"><button id="b">b</button></div>`);
  await page.waitForLoadState();
  const [a, b] = await page.evaluate(() => ["a", "b"].map((i) => getComputedStyle(document.getElementById(i)).boxShadow));
  expect(a).toBe("none");
  expect(b).not.toBe("none");
  expect((await box(page.locator("#b"))).height).toBe(23);
});

test("every pair of colours has enough contrast, and the page of the demo computes the same", async ({ page }) => {
  const all = table(read("desktop95.css"));
  expect(all.map((s) => s.scheme)).toEqual(["classic", "forest", "plum", "sand", "night", "system"]);
  expect(all.flatMap((s) => s.pairs.filter((p) => p.contrast < p.need).map((p) => `${s.scheme} ${p.where} ${p.contrast}`))).toEqual([]);
  await page.goto("/demo/accessibility.html");
  const shown = await page.locator("#table tbody tr").evaluateAll((rows) => rows.map((r) => [...r.cells].slice(1).map((c) => +c.textContent)));
  expect(shown).toEqual(all[0].pairs.map((_, i) => all.slice(0, 5).map((s) => s.pairs[i].contrast)));
});

test("the block for a dark system is the same as the scheme night", () => {
  const { night, system } = schemes(read("desktop95.css"));
  expect(system).toEqual(night);
});

test("the files are not larger than their budget", () => {
  expect(() => execFileSync("node", [fileURLToPath(new URL("../tools/size.mjs", import.meta.url)), "--check"], { stdio: "pipe" })).not.toThrow();
});

test("both languages have the same words, all files the same version", async ({ page }) => {
  await show(page, "", { mode: "plain" });
  const words = await page.evaluate(() => Object.fromEntries(Object.entries(Desktop95.words).map(([k, v]) => [k, Object.keys(v)])));
  expect(words.pl).toEqual(words.en);
  const { version } = JSON.parse(read("package.json"));
  for (const f of ["desktop95.css", "desktop95.js", "desktop95-pixel.css"]) expect(read(f).slice(0, 200)).toContain(`desktop95-web ${version}`);
  expect(read("CHANGELOG.md")).toContain(`## ${version}`);
});
