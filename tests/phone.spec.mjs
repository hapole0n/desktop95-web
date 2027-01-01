// A phone of 390 pixels, with a finger.
import { box, expect, focused, PHONE, test } from "./kit.mjs";

test.use(PHONE);

test("one window at a time, as large as the screen, and nothing to scroll sideways", async ({ page }) => {
  await page.goto("/index.html");
  await page.waitForSelector("[data-ready]");
  const seen = page.locator(".d95-area > .d95-window:visible");
  await expect(seen).toHaveCount(1);
  const b = await box(seen), bar = await box(page.locator(".d95-taskbar"));
  expect([b.x, b.y, b.width]).toEqual([0, 0, 390]);
  expect(Math.abs(b.height - bar.y)).toBeLessThanOrEqual(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.getByRole("button", { name: "Close readme.txt" }).tap();
  await expect(seen).toHaveCount(1); // the next one
});

test("without a window the shortcuts fill the screen, a tap opens one", async ({ page }) => {
  await page.goto("/index.html");
  await page.waitForSelector("[data-ready]");
  await page.evaluate(() => { for (const w of [...Desktop95.desks[0].wins]) w.close(); });
  const names = page.locator(".d95-icons a");
  for (let i = 0; i < await names.count(); i++) await expect(names.nth(i)).toBeInViewport({ ratio: 1 });
  await names.filter({ hasText: "Colours" }).tap();
  await expect(page.getByRole("region", { name: "Colours" })).toBeVisible();
  expect(await focused(page)).toBe("colours");
});

test("the start menu lies above the window and its submenus open inside", async ({ page }) => {
  await page.goto("/index.html");
  await page.waitForSelector("[data-ready]");
  await page.getByRole("button", { name: "Start" }).tap();
  await page.getByRole("menuitem", { name: "Parts" }).tap();
  const item = page.getByRole("menuitem", { name: "Photos" }), b = await box(item);
  expect(b.x + b.width).toBeLessThanOrEqual(390);
  await item.tap();
  await expect(page.getByRole("region", { name: "Photos" })).toBeVisible();
});

test("everything that can be touched is at least 24 pixels high and wide", async ({ page }) => {
  for (const file of ["index.html", "examples/page.html", "demo/accessibility.html"]) {
    await page.goto(`/${file}`);
    await page.waitForSelector("[data-ready]");
    const ids = await page.evaluate(() => Desktop95.desks[0]?.wins.map((w) => w.id) ?? [""]);
    for (const id of ids) {
      if (id) await page.evaluate((i) => { Desktop95.open(i); }, id);
      const small = await page.evaluate(() => [...document.querySelectorAll("button, a, input, select, textarea, summary, [role=option]")].filter((n) => n.checkVisibility({ visibilityProperty: true }) && !n.closest("p, .d95-read li, .d95-table, .d95-skip")).map((n) => {
        const own = n.closest("label") ?? n, r = own.getBoundingClientRect(); // a tap on the words of a check box counts too
        return { what: n.id || n.getAttribute("aria-label") || n.textContent.trim().slice(0, 30) || n.outerHTML.slice(0, 60), w: Math.round(r.width), h: Math.round(r.height) };
      }).filter((x) => x.w < 24 || x.h < 24));
      expect({ file, id, small }).toEqual({ file, id, small: [] });
    }
  }
});

test("the pixels are even: one pixel of the desktop is a whole number of real ones", async ({ browser }) => {
  const pixel = async (options) => {
    const context = await browser.newContext({ ...options, baseURL: process.env.D95_URL }), page = await context.newPage();
    await page.goto("/hello.html");
    await page.waitForSelector("[data-ready]");
    const real = await page.evaluate(() => { const r = document.querySelector(".d95-window").getBoundingClientRect(), n = document.querySelector(".d95-window"); return (r.width / n.offsetWidth) * devicePixelRatio; });
    await context.close();
    return real;
  };
  for (const deviceScaleFactor of [2, 2.25, 2.5, 2.625, 2.75, 2.8125, 3, 3.5, 3.75, 4]) {
    const real = await pixel({ ...PHONE, deviceScaleFactor });
    expect(Math.abs(real - Math.round(real)), `${deviceScaleFactor}`).toBeLessThan(0.02);
  }
  const narrow = { ...PHONE, deviceScaleFactor: 1, isMobile: false, hasTouch: false, baseURL: process.env.D95_URL };
  expect(await pixel(narrow), "a narrow window on an ordinary screen").toBe(1);
  const context = await browser.newContext(narrow), page = await context.newPage();
  for (const file of ["page.html", "portfolio.html"]) { // with the pixel letters and without them: nothing is enlarged here, so long texts have to keep their size
    await page.goto(`/examples/${file}`);
    expect(await page.locator(".d95-read p").first().evaluate((n) => parseFloat(getComputedStyle(n).fontSize)), file).toBeGreaterThanOrEqual(15);
  }
  await context.close();
});
