// The rules of axe (WCAG 2.2 A and AA, best practices) for every window of the demo, every example, every scheme, on a desktop and on a phone.
import { AxeBuilder } from "@axe-core/playwright";
import { expect, PHONE, test } from "./kit.mjs";

const RULES = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
/** With a mouse the buttons of the title bar are as small as in 1995, 16 x 14 pixels, the README says so. For fingers and with data-size="large" they are larger, and then the rule about the size counts. */
const check = async (page, what, small = false, without = []) => {
  const { violations } = await new AxeBuilder({ page }).withTags(RULES).disableRules([...without, ...(small ? ["target-size"] : [])]).analyze();
  expect(violations.map((v) => `${what}: ${v.id}, ${v.help}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 4).join(" | ")}`)).toEqual([]);
};

for (const [device, options] of Object.entries({ desktop: {}, phone: PHONE })) {
  test.describe(device, () => {
    test.use(options);
    const small = device === "desktop";

    test("every window of the demo", async ({ page }) => {
      test.setTimeout(120_000);
      await page.goto("/index.html");
      await page.waitForSelector("[data-ready]");
      await page.evaluate(() => { for (const w of [...Desktop95.desks[0].wins]) w.close(); });
      await check(page, "empty desktop", small, ["page-has-heading-one"]); // the headings are in the windows, and all of them are closed
      for (const id of await page.evaluate(() => Desktop95.desks[0].wins.map((w) => w.id))) {
        await page.evaluate((i) => { for (const w of [...Desktop95.desks[0].wins]) if (w.state === "open") w.close(); Desktop95.open(i); }, id);
        await page.waitForTimeout(250);
        await check(page, id, small);
      }
    });

    test("open menus, a question and a large photo", async ({ page }) => {
      test.setTimeout(60_000);
      await page.goto("/index.html");
      await page.waitForSelector("[data-ready]");
      await page.getByRole("button", { name: "Start" }).click();
      await page.getByRole("menuitem", { name: "Parts" }).click();
      await check(page, "start menu", small);
      await page.getByRole("menuitem", { name: "Dialogs" }).click();
      await page.getByRole("button", { name: "Warning" }).click();
      await check(page, "dialog", small);
      await page.keyboard.press("Escape");
      await page.evaluate(() => { Desktop95.open("photos"); });
      await page.locator(".d95-photos a").first().click();
      await page.waitForTimeout(250);
      await check(page, "large photo", small);
    });

    for (const file of ["hello.html", "examples/portfolio.html", "examples/page.html", "examples/page.pl.html", "demo/accessibility.html"]) {
      test(file, async ({ page }) => {
        await page.goto(`/${file}`);
        await page.waitForSelector("[data-ready]");
        await check(page, file, small);
      });
    }
  });
}

test("every scheme", async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto("/index.html");
  await page.waitForSelector("[data-ready]");
  await page.evaluate(() => { Desktop95.open("controls"); });
  for (const s of ["classic", "forest", "plum", "sand", "night"]) {
    await page.evaluate((x) => { Desktop95.scheme(x); }, s);
    await check(page, s, true);
  }
});

test('data-size="large" makes every target large enough for the rule, also with a mouse', async ({ page }) => {
  for (const file of ["hello.html", "examples/page.html"]) {
    await page.goto(`/${file}`);
    await page.waitForSelector("[data-ready]");
    await page.evaluate(() => { document.documentElement.dataset.size = "large"; });
    await check(page, file);
  }
});
