// The long page: windows as sections, the taskbar as menu.
import { box, expect, PHONE, show, test } from "./kit.mjs";

const LONG = (extra = "") => `<main class="d95-sheet">${["alpha", "beta", "gamma", "delta"].map((n) => `<section class="d95-window d95-wide" id="${n}"><h2>${n}</h2><div class="d95-body" style="height:600px"><p>${n} text</p><button id="b-${n}">press</button></div></section>`).join("")}
  <section class="d95-window d95-wide" id="last"><h2>last</h2><div class="d95-body"><p>short</p></div></section></main>${extra}`;
const long = (page, extra, options) => show(page, LONG(extra), { mode: "d95-page", ...options });
const link = (page, name) => page.locator(`.d95-tasks a[href="#${name}"]`);
const top = (page, id) => page.locator(`#${id}`).evaluate((n) => Math.round(n.getBoundingClientRect().top));

test("without a taskbar in the HTML the script makes one: a button for every window and a start menu", async ({ page }) => {
  await long(page);
  await expect(page.getByRole("navigation", { name: "Sections" }).getByRole("link")).toHaveText(["alpha", "beta", "gamma", "delta", "last"]);
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByRole("menuitem")).toHaveText(["alpha", "beta", "gamma", "delta", "last"]);
  await page.getByRole("menuitem", { name: "gamma" }).click();
  await expect.poll(() => top(page, "gamma")).toBe(12);
  await expect(page.getByRole("menu")).toHaveCount(0);
});

test("while the page scrolls, the window in the upper third is the active one", async ({ page }) => {
  await long(page);
  const now = page.locator(".d95-tasks [aria-current]");
  await expect(now).toHaveText("alpha");
  for (const [y, name] of [[700, "beta"], [1350, "gamma"], [0, "alpha"], [99999, "last"]]) {
    await page.evaluate((v) => scrollTo({ top: v, behavior: "instant" }), y);
    await expect(now).toHaveText(name);
    await expect(page.locator(".d95-window.is-active")).toHaveAttribute("id", name);
  }
});

test("at the end of the page the last window is the active one, in whatever order the browser reports", async ({ page }) => {
  await page.addInitScript(() => { // two observers watch the page, here the one for the upper third always comes later than the one for the end
    window.IntersectionObserver = class extends IntersectionObserver { constructor(f, o) { super((...a) => { if (o?.rootMargin) setTimeout(f, 50, ...a); else f(...a); }, o); } };
  });
  await long(page);
  const now = page.locator(".d95-tasks [aria-current]");
  await page.evaluate(() => scrollTo({ top: 99999, behavior: "instant" }));
  await page.waitForTimeout(300);
  await expect(now).toHaveText("last");
  await page.evaluate(() => scrollBy({ top: -200, behavior: "instant" })); // the end is out of sight again
  await expect(now).toHaveText("delta");
});

test("a click in the taskbar goes to the section, also to a short one at the end", async ({ page }) => {
  await long(page);
  await link(page, "last").click();
  await expect(page.locator(".d95-tasks [aria-current]")).toHaveText("last");
  await page.waitForTimeout(900); // the smooth scrolling is over, and it stays so
  await expect(page.locator(".d95-tasks [aria-current]")).toHaveText("last");
  await expect(page.locator("#last")).toBeInViewport({ ratio: 1 });
  await link(page, "beta").click();
  await expect.poll(() => top(page, "beta")).toBe(12);
  await expect(page.locator(".d95-tasks [aria-current]")).toHaveText("beta");
});

test("minimize leaves the title bar, the taskbar brings the section back", async ({ page }) => {
  await long(page);
  await page.getByRole("button", { name: "Minimize beta" }).click();
  expect((await box(page.locator("#beta"))).height).toBeLessThan(30);
  await expect(page.locator("#b-beta")).toBeHidden();
  await expect(page.getByRole("button", { name: "Restore beta" })).toBeFocused();
  await link(page, "beta").click();
  await expect(page.locator("#b-beta")).toBeVisible();
  await expect.poll(() => top(page, "beta")).toBe(12);
});

test("maximize fills the screen, the rest cannot be reached, Escape brings it back", async ({ page }) => {
  await long(page);
  await page.getByRole("button", { name: "Maximize beta" }).click();
  expect(await box(page.locator("#beta"))).toEqual({ x: 0, y: 0, width: 1280, height: 720 - 28 });
  expect(await page.locator("#alpha").evaluate((n) => n.inert)).toBe(true);
  await page.waitForTimeout(200); // the page behind is shorter now, that must not change the active window
  await expect(page.locator(".d95-window.is-active")).toHaveAttribute("id", "beta");
  await page.mouse.wheel(0, 500);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Maximize beta" })).toBeFocused();
  expect(await page.locator("#alpha").evaluate((n) => n.inert)).toBe(false);
  await page.getByRole("button", { name: "Maximize beta" }).click();
  await link(page, "delta").click(); // another section from the taskbar: the full window makes room
  await expect(page.locator(".is-max")).toHaveCount(0);
  await expect.poll(() => top(page, "delta")).toBe(12);
});

test("data-buttons says which buttons a section has", async ({ page }) => {
  await show(page, `<main class="d95-sheet"><section class="d95-window" id="a" data-buttons=""><h2>a</h2><p>x</p></section><section class="d95-window" id="b" data-buttons="maximize"><h2>b</h2><p>y</p></section></main>`, { mode: "d95-page" });
  await expect(page.locator("#a button")).toHaveCount(0);
  await expect(page.locator("#b button")).toHaveCount(1);
});

test("nothing moves when the script arrives: layout shift 0", async ({ page }) => {
  await page.addInitScript(() => { window.shift = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.shift += e.value; }).observe({ type: "layout-shift", buffered: true }); });
  await page.route("**/desktop95.js", async (r) => { await new Promise((d) => setTimeout(d, 400)); await r.continue(); });
  await page.goto("/examples/page.html");
  const before = await page.evaluate(() => [...document.querySelectorAll(".d95-window")].map((n) => Math.round(n.getBoundingClientRect().top)));
  await page.waitForSelector("[data-ready]");
  expect(await page.evaluate(() => [...document.querySelectorAll(".d95-window")].map((n) => Math.round(n.getBoundingClientRect().top)))).toEqual(before);
  expect(await page.evaluate(() => window.shift)).toBeLessThan(0.001);
});

for (const width of [320, 390, 640, 820, 1024, 1280, 1920]) {
  test(`the example fits into ${width} pixels, in both languages`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const file of ["page.html", "page.pl.html"]) {
      await page.goto(`/examples/${file}`);
      await page.waitForSelector("[data-ready]");
      const { wide, cut } = await page.evaluate(() => ({
        wide: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        cut: [...document.querySelectorAll("h1, h2, p, td, th, figcaption, .d95-button, .d95-tray *")].filter((n) => n.checkVisibility() && n.scrollWidth > n.clientWidth + 1 && getComputedStyle(n).display !== "inline").map((n) => n.textContent.trim().slice(0, 40)),
      }));
      expect({ file, wide, cut }).toEqual({ file, wide: 0, cut: [] });
    }
  });
}

test("English and Polish: the tray says which language it is and leads to the other one", async ({ page }) => {
  await page.goto("/examples/page.html");
  await expect(page.getByRole("link", { name: "English" })).toHaveAttribute("aria-current", "page");
  await page.getByRole("link", { name: "polski" }).click();
  await expect(page).toHaveTitle("Chromowane kule, strona z okien");
  await expect(page.getByRole("button", { name: "Minimalizuj Film" })).toBeVisible();
  const shape = () => page.evaluate(() => [...document.querySelectorAll("main *")].map((n) => n.tagName + (n.id && !/\d$/.test(n.id) ? `#${n.id}` : "")).join(" "));
  const pl = await shape();
  await page.goto("/examples/page.html");
  expect(pl.replace(/-(minimize|maximize)/g, "")).toBe((await shape()).replace(/-(minimize|maximize)/g, "")); // both have the same parts in the same order
});

test("without JavaScript the page is complete, the taskbar still is the menu", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL: process.env.D95_URL, viewport: { width: 1280, height: 720 } }), page = await context.newPage();
  await page.goto("/examples/page.html");
  await page.locator('.d95-tasks a[href="#photos"]').click();
  await expect(page.locator("#photos h2")).toBeInViewport();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await context.close();
});

test("a skip link is the first thing for the keyboard", async ({ page }) => {
  await page.goto("/examples/page.html");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to the text" })).toBeFocused();
  await expect(page.getByRole("link", { name: "Skip to the text" })).toBeInViewport();
});

test("the focus is never behind the taskbar", async ({ page }) => {
  await long(page);
  const bar = (await box(page.locator(".d95-taskbar"))).y;
  for (const n of ["alpha", "beta", "gamma", "delta"]) {
    await page.locator(`#b-${n}`).focus();
    await expect.poll(async () => { const b = await box(page.locator(`#b-${n}`)); return b.y >= 0 && b.y + b.height <= bar; }).toBe(true);
  }
});

test("films play only while they are seen", async ({ page }) => {
  await page.goto("/examples/page.html");
  const paused = () => page.locator("video").evaluate((v) => v.paused);
  await page.locator("#film").scrollIntoViewIfNeeded();
  await expect.poll(paused).toBe(false);
  await page.evaluate(() => scrollTo({ top: 99999, behavior: "instant" }));
  await expect.poll(paused).toBe(true);
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await page.locator("#film").scrollIntoViewIfNeeded();
  await expect.poll(paused).toBe(false);
  await page.getByRole("button", { name: "Pause" }).click(); // the visitor stopped it: it does not begin again by itself
  await page.evaluate(() => scrollTo({ top: 99999, behavior: "instant" }));
  await page.waitForTimeout(200);
  await page.locator("#film").scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  expect(await paused()).toBe(true);
});

test.describe("on a phone", () => {
  test.use(PHONE);
  test("the bar says where you are, the start menu has all sections", async ({ page }) => {
    await page.goto("/examples/page.pl.html");
    await page.waitForSelector("[data-ready]");
    await expect(page.locator(".d95-tasks > a:visible")).toHaveText(["Chromowane kule"]);
    await page.getByRole("button", { name: "Start" }).tap();
    await expect(page.getByRole("menuitem")).toHaveCount(7);
    await page.getByRole("menuitem", { name: "Liczby" }).tap();
    await expect(page.locator(".d95-tasks > a:visible")).toHaveText(["Liczby"]);
    await expect(page.locator("#numbers h2")).toBeInViewport();
  });
});
