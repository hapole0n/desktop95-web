// What the README promises in its first lines: three files, a double click, a window.
import { copyFileSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { box, drag, expect, show, test } from "./kit.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const hello = readFileSync(join(root, "hello.html"), "utf8");

test("three files in a folder and a double click give a window that works", async ({ page }) => {
  const folder = mkdtempSync(join(tmpdir(), "d95-"));
  for (const f of ["hello.html", "desktop95.css", "desktop95.js"]) copyFileSync(join(root, f), join(folder, f));
  await page.goto(pathToFileURL(join(folder, "hello.html")).href); // no server, as after a double click
  const win = page.getByRole("region", { name: "hello.txt" });
  await expect(win).toBeVisible();
  const before = await box(win);
  await drag(page, { x: before.x + 60, y: before.y + 10 }, 120, 80);
  expect(await box(win)).toEqual({ ...before, x: before.x + 120, y: before.y + 80 });
  await page.getByRole("button", { name: "Close hello.txt" }).click();
  await expect(win).toBeHidden();
  await page.getByRole("link", { name: "hello.txt" }).click();
  await expect(win).toBeVisible();
});

test("the first page has at most 20 lines, and the README shows exactly this page", () => {
  expect(hello.trimEnd().split("\n").length).toBeLessThanOrEqual(20);
  for (const f of ["README.md", "README.pl.md"]) expect(readFileSync(join(root, f), "utf8")).toContain("```html\n" + hello + "```");
});

test("the portfolio has less than 40 lines", () => {
  expect(readFileSync(join(root, "examples/portfolio.html"), "utf8").trimEnd().split("\n").length).toBeLessThan(40);
});

test("every part of the demo shows its code, and it is the code that stands in the file", async ({ page }) => {
  const flat = (t) => t.replace(/\s+/g, " "), file = flat(readFileSync(join(root, "index.html"), "utf8"));
  await page.goto("/index.html");
  await page.waitForSelector("[data-ready]");
  for (const [id, name] of [["menus", "notes.txt"], ["film", "spheres.mp4"]]) { // these two open it in a window of its own
    await page.evaluate((i) => { Desktop95.open(i); document.querySelector(`[data-code="${i}"]`).click(); }, id);
    const code = page.getByRole("region", { name: `Code of ${name}` });
    await expect(code).toBeVisible();
    expect(flat(await code.locator("pre").textContent())).toBe(new RegExp(`<section class="d95-window" id="${id}".*?</section>`).exec(file)[0]);
  }
  const shown = await page.locator(".demo-pair > .demo-code").allTextContents();
  expect(shown).toHaveLength(6); // fields, list, table, tree, tabs, photos
  for (const code of shown) expect(file).toContain(`> ${flat(code)} </div>`); // all of it, from the first tag to the last
});

test("a screen reader finds the window, its buttons, the text and the taskbar", async ({ page }) => {
  await page.goto("/hello.html");
  await expect(page.locator("body")).toMatchAriaSnapshot(`
    - main:
      - list:
        - listitem:
          - link "hello.txt"
      - region "hello.txt":
        - button "Window menu hello.txt"
        - heading "hello.txt" [level=1]
        - button "Minimize hello.txt"
        - button "Maximize hello.txt"
        - button "Close hello.txt"
        - paragraph: This window moves, resizes, minimizes and closes.
    - navigation "Taskbar":
      - group "Open windows":
        - button "hello.txt" [pressed]
      - text: /\\d\\d:\\d\\d/
  `);
});

test("import works too", async ({ page }) => {
  await show(page, "", { head: `<script type="module">
    import { dialog, open, desks } from "/desktop95.mjs";
    document.addEventListener("d95:ready", () => {});
    window.made = () => open({ id: "new", title: "made.txt", body: "from a module" });
    window.kinds = [typeof dialog, Array.isArray(desks)];
  </script>` });
  await page.waitForFunction(() => window.made);
  await page.evaluate(() => window.made());
  await expect(page.getByRole("region", { name: "made.txt" })).toContainText("from a module");
  expect(await page.evaluate(() => window.kinds)).toEqual(["function", true]);
});

test("without JavaScript the windows are a readable page", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL: process.env.D95_URL }), page = await context.newPage();
  await page.goto("/examples/portfolio.html");
  for (const name of ["about me", "projects", "contact"]) await expect(page.getByRole("heading", { name })).toBeVisible();
  await context.close();
});
