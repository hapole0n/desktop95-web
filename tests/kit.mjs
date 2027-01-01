import { test as base, expect } from "@playwright/test";

export { expect };
export const PHONE = { viewport: { width: 390, height: 780 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };

/** Every test fails when the page reports an error or asks for a file that is not there. */
export const test = base.extend({
  baseURL: async ({}, use) => use(process.env.D95_URL),
  page: async ({ page }, use) => {
    const bad = [];
    page.on("pageerror", (e) => bad.push(e.message));
    page.on("console", (m) => { if (m.type() === "error") bad.push(m.text()); });
    page.on("response", (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.url()}`); });
    await use(page);
    expect(bad, "errors on the page").toEqual([]);
  },
});

/** A small page with the kit. The tests that need a certain HTML write it here, so that it stands beside what is expected. */
export async function show(page, body, { mode = "d95-desktop", attributes = "", lang = "en", head = "" } = {}) {
  await page.route("**/test.html", (r) => r.fulfill({
    contentType: "text/html",
    body: `<!doctype html><html lang="${lang}" class="d95"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Test</title>
      <link rel="icon" href="data:,"><link rel="stylesheet" href="/desktop95.css"><link rel="stylesheet" href="/desktop95-pixel.css">${head}<script defer src="/desktop95.js"></script></head>
      <body class="${mode}" ${attributes}>${body}</body></html>`,
  }));
  await page.goto("/test.html");
  await page.waitForFunction(() => document.querySelector("[data-ready]") || !document.querySelector(".d95-desktop, .d95-page"));
}

export const box = (locator) => locator.boundingBox().then((b) => b && Object.fromEntries(Object.entries(b).map(([k, v]) => [k, Math.round(v)])));

/** Drags with the mouse in a few steps, as a hand does. */
export async function drag(page, from, dx, dy) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + dx / 2, from.y + dy / 2);
  await page.mouse.move(from.x + dx, from.y + dy);
  await page.mouse.up();
}

/** Name and role of what has the focus, as a screen reader gets it. */
export const focused = (page) => page.evaluate(() => { const n = document.activeElement; return n === document.body ? "page" : n.id || n.getAttribute("aria-label") || n.textContent.trim(); });
