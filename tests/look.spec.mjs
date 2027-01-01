// Golden pictures at 1x and 2x, the phone at 3x: a change of the look shows up here, unless a colour differs only a little. New ones: npx playwright test look --update-snapshots
// They were taken with Chromium on Linux with the pixel letters, on other systems this file is skipped.
import { expect, test } from "./kit.mjs";

test.skip(process.platform !== "linux", "the golden pictures belong to Chromium on Linux");

const WINDOWS = ["welcome", "controls", "menus", "lists", "tabs", "dialogs", "photos", "colours", "keys"];
/** Nothing that changes by itself: the clock stands, films do not play. */
const quiet = async (page) => { await page.emulateMedia({ reducedMotion: "reduce" }); await page.clock.install({ time: new Date("1995-08-14T12:00:00") }); await page.clock.pauseAt(new Date("1995-08-14T12:34:00")); };
const ready = async (page) => { await page.waitForSelector("[data-ready]"); await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode().catch(() => {}))); }); };

for (const deviceScaleFactor of [1, 2]) {
  test.describe(`${deviceScaleFactor}x`, () => {
    test.use({ deviceScaleFactor, viewport: { width: 1024, height: 640 } });

    test("the parts", async ({ page }) => {
      test.setTimeout(90_000);
      await quiet(page);
      await page.goto("/index.html");
      await ready(page);
      for (const id of WINDOWS) {
        await page.evaluate((i) => { for (const w of [...Desktop95.desks[0].wins]) if (w.state === "open") w.close(); Desktop95.open(i); }, id);
        await expect(page.locator(`#${id}`)).toHaveScreenshot(`${id}-${deviceScaleFactor}x.png`);
      }
    });

    test("desktop, start menu, dialog", async ({ page }) => {
      await quiet(page);
      await page.goto("/index.html");
      await ready(page);
      await page.evaluate(() => { Desktop95.desks[0].find("film").close(); });
      await page.getByRole("button", { name: "Start" }).click();
      await page.getByRole("menuitem", { name: "Parts" }).click();
      await expect(page).toHaveScreenshot(`desktop-${deviceScaleFactor}x.png`);
      await page.getByRole("menuitem", { name: "Dialogs" }).click();
      await page.getByRole("button", { name: "Question" }).click();
      await expect(page).toHaveScreenshot(`dialog-${deviceScaleFactor}x.png`);
    });
  });
}

for (const scheme of ["forest", "plum", "sand", "night"]) {
  test(`scheme ${scheme}`, async ({ page }) => {
    await quiet(page);
    await page.goto("/index.html");
    await ready(page);
    await page.evaluate((s) => { Desktop95.scheme(s); Desktop95.open("controls"); }, scheme);
    await expect(page.locator("#controls")).toHaveScreenshot(`scheme-${scheme}.png`);
  });
}

test.describe("phone", () => {
  test.use({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  test("demo and long page", async ({ page }) => {
    await quiet(page);
    await page.goto("/index.html");
    await ready(page);
    await expect(page).toHaveScreenshot("phone.png");
    await page.goto("/examples/page.html");
    await ready(page);
    await expect(page).toHaveScreenshot("phone-page.png");
  });
});
