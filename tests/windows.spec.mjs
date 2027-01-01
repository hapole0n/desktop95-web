import { box, drag, expect, focused, show, test } from "./kit.mjs";

const TWO = `
  <ul class="d95-icons"><li><a href="#one">one</a></li><li><a href="#two">two</a></li><li><a href="#three">three</a></li></ul>
  <section class="d95-window" id="one" data-x="200" data-y="40" data-w="300" data-h="200"><h2>one</h2><p>first <a href="#two" id="to-two">two</a></p><button id="in-one">press</button></section>
  <section class="d95-window" id="two" data-x="400" data-y="120" data-w="300" data-h="200"><h2>two</h2><p>second</p><button id="in-two">press</button></section>
  <section class="d95-window" id="three" data-closed><h2>three</h2><p>third</p></section>`;
const win = (page, name) => page.getByRole("region", { name, exact: true });
const task = (page, name) => page.getByRole("group", { name: "Open windows" }).getByRole("button", { name, exact: true });

test.describe("with the pointer", () => {
  test("a window moves and its title never leaves the desktop", async ({ page }) => {
    await show(page, TWO);
    const at = await box(win(page, "two"));
    await drag(page, { x: at.x + 100, y: at.y + 10 }, -150, 60);
    expect(await box(win(page, "two"))).toEqual({ ...at, x: at.x - 150, y: at.y + 60 });
    await drag(page, { x: at.x - 50, y: at.y + 70 }, -900, -900);
    let b = await box(win(page, "two"));
    expect(b.y).toBe(0);
    expect(b.x + b.width).toBeGreaterThanOrEqual(60);
    await drag(page, { x: b.x + b.width - 60, y: 8 }, 3000, 3000);
    b = await box(win(page, "two"));
    expect(b.x).toBeLessThanOrEqual(1280 - 60);
    expect(b.y).toBeLessThanOrEqual(720 - 28 - 22);
  });

  test("the corner and the edges resize", async ({ page }) => {
    await show(page, TWO);
    const at = await box(win(page, "two"));
    await drag(page, { x: at.x + at.width - 3, y: at.y + at.height - 3 }, 70, 50);
    expect(await box(win(page, "two"))).toEqual({ ...at, width: 370, height: 250 });
    await drag(page, { x: at.x + 368, y: at.y + 100 }, -600, 0);
    expect((await box(win(page, "two"))).width).toBe(160); // the smallest
  });

  test("a click brings a window to the front, only its title is blue", async ({ page }) => {
    await show(page, TWO);
    const colour = (n) => win(page, n).locator(".d95-title").evaluate((h) => getComputedStyle(h).backgroundColor);
    await win(page, "one").getByText("first").click();
    expect(await colour("one")).toBe("rgb(0, 0, 128)");
    expect(await colour("two")).toBe("rgb(108, 108, 108)");
    expect(await page.evaluate(() => document.elementFromPoint(450, 180).closest(".d95-window").id)).toBe("one");
    await expect(task(page, "one")).toHaveAttribute("aria-pressed", "true");
    await expect(task(page, "two")).toHaveAttribute("aria-pressed", "false");
  });

  test("a double click on the title fills the desktop and gives the old place back", async ({ page }) => {
    await show(page, TWO);
    const at = await box(win(page, "two")), title = win(page, "two").getByRole("heading");
    await title.dblclick();
    expect(await box(win(page, "two"))).toEqual({ x: 0, y: 0, width: 1280, height: 720 - 28 });
    await expect(win(page, "two").getByRole("button", { name: "Restore two" })).toBeVisible();
    await title.dblclick();
    expect(await box(win(page, "two"))).toEqual(at);
  });

  test("Move in the menu of the window follows the pointer without a button held down", async ({ page }) => {
    await show(page, TWO);
    const at = await box(win(page, "two"));
    await page.getByRole("button", { name: "Window menu two" }).click();
    await page.getByRole("menuitem", { name: "Move" }).click();
    await page.mouse.move(600, 300);
    await page.mouse.move(640, 330);
    await page.mouse.click(640, 330);
    await page.mouse.move(800, 500);
    expect(await box(win(page, "two"))).toEqual({ ...at, x: at.x + 40, y: at.y + 30 });
  });

  test('data-drag="outline" moves only a frame until the button is released', async ({ page }) => {
    await show(page, TWO, { attributes: 'data-drag="outline"' });
    const at = await box(win(page, "two"));
    await page.mouse.move(at.x + 100, at.y + 10);
    await page.mouse.down();
    await page.mouse.move(at.x + 200, at.y + 60);
    expect(await box(win(page, "two"))).toEqual(at);
    expect(await box(page.locator(".d95-outline"))).toEqual({ ...at, x: at.x + 100, y: at.y + 50 });
    await page.mouse.up();
    expect(await box(win(page, "two"))).toEqual({ ...at, x: at.x + 100, y: at.y + 50 });
    await expect(page.locator(".d95-outline")).toHaveCount(0);
  });
});

test.describe("with the keyboard", () => {
  test("a shortcut opens a window, closing it gives the focus back", async ({ page }) => {
    await show(page, TWO);
    await page.getByRole("link", { name: "one" }).focus();
    await page.keyboard.press("t"); // a letter jumps to the next name that begins with it
    await page.keyboard.press("t");
    await page.keyboard.press("Enter");
    await expect(win(page, "three")).toBeFocused();
    await page.keyboard.press("Tab");
    expect(await focused(page)).toBe("three-menu");
    for (let i = 0; i < 3; i++) await page.keyboard.press("Tab");
    expect(await focused(page)).toBe("three-close");
    await page.keyboard.press("Enter");
    await expect(win(page, "three")).toBeHidden();
    await expect(page.getByRole("link", { name: "three" })).toBeFocused();
  });

  test("arrow keys walk over the shortcuts", async ({ page }) => {
    await show(page, TWO);
    await page.getByRole("link", { name: "one" }).focus();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("link", { name: "three" })).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(page.locator(".d95-icons a[href='#two']")).toBeFocused();
  });

  test("Move and Size: 10 pixels, with Shift 1, Escape takes it back", async ({ page }) => {
    await show(page, TWO);
    const at = await box(win(page, "two")), menu = page.getByRole("button", { name: "Window menu two" });
    const choose = async (letter) => { await menu.press("Enter"); await page.keyboard.press(letter); await page.keyboard.press("Enter"); };
    await choose("m");
    for (const k of ["ArrowRight", "ArrowRight", "ArrowDown", "Shift+ArrowLeft", "Enter"]) await page.keyboard.press(k);
    expect(await box(win(page, "two"))).toEqual({ ...at, x: at.x + 19, y: at.y + 10 });
    await choose("s");
    for (const k of ["ArrowRight", "ArrowDown", "ArrowDown", "Enter"]) await page.keyboard.press(k);
    expect(await box(win(page, "two"))).toEqual({ x: at.x + 19, y: at.y + 10, width: at.width + 10, height: at.height + 20 });
    await choose("m");
    for (const k of ["ArrowRight", "ArrowRight", "Escape"]) await page.keyboard.press(k);
    expect((await box(win(page, "two"))).x).toBe(at.x + 19);
    await expect(win(page, "two")).toBeFocused();
  });

  test("F6 goes through all windows, also the minimized ones", async ({ page }) => {
    await show(page, TWO);
    await page.getByRole("button", { name: "Minimize one" }).click();
    await win(page, "two").focus();
    await page.keyboard.press("F6");
    await expect(win(page, "one")).toBeFocused();
    await expect(page.locator(".d95-switch")).toContainText("one");
    await page.keyboard.press("Shift+F6");
    await expect(win(page, "two")).toBeFocused();
    await expect(page.locator(".d95-switch")).toHaveCount(0); // after a moment
  });

  test("F6 goes forward, Shift+F6 goes back", async ({ page }) => {
    await show(page, TWO.replace(" data-closed", ""));
    await win(page, "one").focus();
    for (const [key, name] of [["F6", "two"], ["F6", "three"], ["F6", "one"], ["Shift+F6", "three"]]) {
      await page.keyboard.press(key);
      await expect(win(page, name)).toBeFocused();
    }
  });

  test("the focus on something in a window brings the window to the front", async ({ page }) => {
    await show(page, TWO);
    await page.locator("#in-one").focus();
    await expect(win(page, "one")).toHaveClass(/is-active/);
  });

  test("Tab does not reach what lies behind a full window", async ({ page }) => {
    await show(page, TWO);
    await page.getByRole("button", { name: "Maximize two" }).click();
    const seen = new Set();
    for (let i = 0; i < 14; i++) { await page.keyboard.press("Tab"); seen.add(await focused(page)); }
    expect([...seen]).toContain("in-two");
    for (const hidden of ["in-one", "one", "to-two", "one-close"]) expect([...seen].filter((s) => s === hidden && s !== "one")).toEqual([]);
    expect(await page.locator("#in-one").isVisible()).toBe(false);
  });
});

test("Tab into the part of a window that hangs over the edge brings the window back, the desktop itself never scrolls", async ({ page }) => {
  await show(page, TWO);
  await page.evaluate(() => { const w = Desktop95.desks[0].find("two"); document.querySelector("#in-two").style.marginLeft = "180px"; w.place({ x: 1100, y: 600 }); });
  await win(page, "two").focus();
  for (let i = 0; i < 5; i++) await page.keyboard.press("Tab");
  await expect(page.locator("#in-two")).toBeFocused();
  await expect(page.locator("#in-two")).toBeInViewport({ ratio: 1 });
  const b = await box(page.locator("#in-two"));
  expect(b.y + b.height).toBeLessThanOrEqual(720 - 28);
  expect(await page.evaluate(() => [document.body, document.querySelector(".d95-area")].map((n) => n.scrollLeft + n.scrollTop))).toEqual([0, 0]);
});

test("minimize goes to the taskbar and comes back from there", async ({ page }) => {
  await show(page, TWO);
  await page.getByRole("button", { name: "Minimize two" }).click();
  await expect(win(page, "two")).toBeHidden();
  await expect(task(page, "two")).toBeFocused();
  await expect(page.getByRole("status")).toHaveText("two minimized");
  await expect(win(page, "one")).toHaveClass(/is-active/);
  await page.keyboard.press("Enter");
  await expect(win(page, "two")).toBeFocused();
  await task(page, "two").click(); // the button of the active window minimizes it, as in 1995
  await expect(win(page, "two")).toBeHidden();
});

test("a link inside a window opens another one, and the focus finds its way back", async ({ page }) => {
  await show(page, TWO);
  await page.getByRole("button", { name: "Close two" }).click();
  await page.locator("#to-two").click();
  await expect(win(page, "two")).toBeFocused();
  await page.getByRole("button", { name: "Close two" }).press("Enter");
  await expect(page.locator("#to-two")).toBeFocused();
});

test("d95:close can be stopped while something is not saved", async ({ page }) => {
  await show(page, TWO);
  await page.evaluate(() => { window.stop = true; document.addEventListener("d95:close", (e) => { if (window.stop) e.preventDefault(); }); });
  await page.getByRole("button", { name: "Close two" }).click();
  await expect(win(page, "two")).toBeVisible();
  await page.evaluate(() => { window.stop = false; });
  await page.getByRole("button", { name: "Close two" }).click();
  await expect(win(page, "two")).toBeHidden();
});

test("with data-remember the windows are where they were left, without it nothing is stored", async ({ page }) => {
  await show(page, TWO, { attributes: 'data-remember="test"' });
  const at = await box(win(page, "two"));
  await drag(page, { x: at.x + 100, y: at.y + 10 }, 90, 70);
  await page.getByRole("button", { name: "Minimize one" }).click();
  await page.locator(".d95-icons a[href='#three']").click();
  await page.reload();
  await page.waitForSelector("[data-ready]");
  expect(await box(win(page, "two"))).toEqual({ ...at, x: at.x + 90, y: at.y + 70 });
  await expect(win(page, "one")).toBeHidden();
  await expect(task(page, "one")).toBeVisible();
  await expect(win(page, "three")).toHaveClass(/is-active/);
  await page.evaluate(() => localStorage.clear());
  await show(page, TWO);
  await drag(page, { x: at.x + 100, y: at.y + 10 }, 50, 50);
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
});

test("a damaged memory does not hurt", async ({ page }) => {
  await show(page, TWO, { attributes: 'data-remember="test"' });
  await page.evaluate(() => localStorage.setItem("d95:test", "{not json"));
  await page.reload();
  await expect(win(page, "one")).toBeVisible();
  await page.evaluate(() => { Desktop95.desks[0].save = () => {}; localStorage.setItem("d95:test", JSON.stringify({ two: { box: { x: 99999, y: -50, w: 5, h: 1 }, state: "open" } })); });
  await page.reload();
  const b = await box(win(page, "two"));
  expect(b).toEqual({ x: 1220, y: 0, width: 160, height: 60 }); // pulled back to the desktop
});

test("on a small desktop every window begins inside of it", async ({ page }) => {
  await page.setViewportSize({ width: 660, height: 300 });
  await show(page, TWO);
  const b = await box(win(page, "two"));
  expect([b.x + b.width, b.y + b.height]).toEqual([660, 300 - 28]);
});

test("a smaller browser window leaves every title in reach", async ({ page }) => {
  await show(page, TWO.replace('data-x="400"', 'data-x="900"'));
  await page.setViewportSize({ width: 700, height: 400 });
  await expect.poll(async () => (await box(win(page, "two"))).x).toBeLessThanOrEqual(640);
});

test("a desktop in a part of a page keeps to its place", async ({ page }) => {
  await show(page, `<p id="above">text above</p><div class="d95-desktop" style="width:700px;height:400px">${TWO}</div>`, { mode: "plain" });
  const at = await box(win(page, "one")), desk = await box(page.locator(".d95-desktop"));
  expect(at).toEqual({ x: desk.x + 200, y: desk.y + 40, width: 300, height: 200 });
  await drag(page, { x: at.x + 60, y: at.y + 10 }, 0, 900);
  const b = await box(win(page, "one"));
  expect(b.y + 22).toBeLessThanOrEqual(desk.y + 400 - 28);
});

test("a window made by the script", async ({ page }) => {
  await show(page, TWO);
  const [same, title] = await page.evaluate(() => {
    const w = Desktop95.open({ id: "new", title: "new.txt", body: "made later", x: 300, y: 200, w: 260, fixed: true });
    w.title = "renamed.txt";
    return [Desktop95.open("new") === w, w.title];
  });
  expect(same).toBe(true);
  expect(title).toBe("renamed.txt");
  await expect(win(page, "renamed.txt")).toContainText("made later");
  await expect(task(page, "renamed.txt")).toBeVisible();
  await expect(page.getByRole("button", { name: "Maximize renamed.txt" })).toHaveCount(0);
  expect(await box(win(page, "renamed.txt"))).toMatchObject({ x: 300, y: 200, width: 260 });
});

test("an address with # opens the window", async ({ page }) => {
  await show(page, TWO);
  await page.goto("/test.html#three");
  await page.reload();
  await expect(win(page, "three")).toBeVisible();
  await expect(win(page, "three")).toHaveClass(/is-active/);
});

test("the names are in the language of the page", async ({ page }) => {
  await show(page, TWO, { lang: "pl" });
  await expect(page.getByRole("button", { name: "Zamknij two" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Pasek zadań" })).toBeVisible();
  await page.getByRole("button", { name: "Minimalizuj two" }).click();
  await expect(page.getByRole("status")).toHaveText("two zminimalizowane");
});
