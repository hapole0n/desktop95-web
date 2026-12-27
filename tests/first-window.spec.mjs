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

test("the portfolio has at most 40 lines", () => {
  expect(readFileSync(join(root, "examples/portfolio.html"), "utf8").trimEnd().split("\n").length).toBeLessThanOrEqual(40);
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
