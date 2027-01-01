import { expect, focused, show, test } from "./kit.mjs";

const BAR = `<section class="d95-window" id="w" data-w="400"><h2>w</h2>
  <ul class="d95-menubar" aria-label="Main">
    <li><button>File</button><ul>
      <li><button id="new">New</button></li>
      <li><button>Send to</button><ul><li><button id="mail">Mail</button></li><li><button id="disk">Disk</button></li></ul></li>
      <li><hr></li>
      <li><button id="print" disabled>Print</button></li>
      <li><a id="link" href="#w">Link</a></li></ul></li>
    <li><button>View</button><ul>
      <li><button id="grid" data-check="off">Grid</button></li>
      <li><button id="small" data-group="size" data-check="on">Small</button></li>
      <li><button id="large" data-group="size" data-check="off">Large</button></li></ul></li>
  </ul><input id="text" aria-label="Text"></section>`;
const chosen = (page) => page.evaluate(() => { window.got = []; document.addEventListener("click", (e) => { if (e.target.id) window.got.push(e.target.id); }); });

test.describe("menu bar", () => {
  test.beforeEach(async ({ page }) => { await show(page, BAR); await chosen(page); });

  test("arrow keys, submenus, letters and Escape", async ({ page }) => {
    const item = (name) => page.getByRole("menuitem", { name, exact: true });
    await item("File").focus();
    await page.keyboard.press("ArrowDown");
    await expect(item("New")).toBeFocused();
    await expect(item("File")).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("s");
    await expect(item("Send to")).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(item("Mail")).toBeFocused();
    await page.keyboard.press("End");
    await expect(item("Disk")).toBeFocused();
    await page.keyboard.press("ArrowLeft");
    await expect(item("Send to")).toBeFocused();
    await expect(item("Mail")).toBeHidden();
    await page.keyboard.press("ArrowLeft"); // from the first menu to the neighbour in the bar, around the end
    await expect(page.getByRole("menuitemcheckbox", { name: "Grid" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(item("View")).toBeFocused();
    await expect(page.getByRole("menu")).toHaveCount(0);
  });

  test("Enter runs the command, and the focus returns to the text", async ({ page }) => {
    await page.locator("#text").focus();
    await page.keyboard.press("Shift+Tab");
    await expect(page.getByRole("menuitem", { name: "File" })).toBeFocused();
    for (const k of ["Enter", "ArrowDown", "ArrowRight", "Enter"]) await page.keyboard.press(k);
    expect(await page.evaluate(() => window.got)).toEqual(["mail"]);
    await expect(page.locator("#text")).toBeFocused();
    await expect(page.getByRole("menu")).toHaveCount(0);
  });

  test("a disabled item can be read and does nothing", async ({ page }) => {
    await page.getByRole("menuitem", { name: "File" }).click();
    await page.getByRole("menuitem", { name: "Print" }).click({ force: true });
    expect(await page.evaluate(() => window.got)).toEqual([]);
    await expect(page.getByRole("menuitem", { name: "Print" })).toHaveAttribute("aria-disabled", "true");
    await expect(page.getByRole("menuitem", { name: "Print" })).toBeVisible();
  });

  test("check marks and one of many", async ({ page }) => {
    const view = page.getByRole("menuitem", { name: "View" });
    await view.click();
    await page.getByRole("menuitemcheckbox", { name: "Grid" }).click();
    await view.click();
    await expect(page.getByRole("menuitemcheckbox", { name: "Grid" })).toBeChecked();
    await page.getByRole("menuitemradio", { name: "Large" }).click();
    await view.click();
    await expect(page.getByRole("menuitemradio", { name: "Large" })).toBeChecked();
    await expect(page.getByRole("menuitemradio", { name: "Small" })).not.toBeChecked();
  });

  test("with the mouse: an open menu follows, a click outside closes it", async ({ page }) => {
    await page.getByRole("menuitem", { name: "View" }).hover();
    await expect(page.getByRole("menu")).toHaveCount(0); // nothing opens by itself
    await page.getByRole("menuitem", { name: "File" }).click();
    await page.getByRole("menuitem", { name: "View" }).hover();
    await expect(page.getByRole("menuitemcheckbox", { name: "Grid" })).toBeVisible();
    await expect(page.getByRole("menuitem", { name: "New" })).toBeHidden();
    await page.mouse.click(900, 500);
    await expect(page.getByRole("menu")).toHaveCount(0);
  });
});

test("start menu: opens, walks, closes and gives the focus back", async ({ page }) => {
  await show(page, `<section class="d95-window" id="w" data-closed><h2>w</h2></section>
    <nav class="d95-taskbar"><ul class="d95-start" data-side="test"><li><button>More</button><ul><li><a href="#w">Window</a></li></ul></li><li><button id="other">Other</button></li></ul><div class="d95-tray"><span class="d95-clock"></span></div></nav>`);
  const go = page.getByRole("button", { name: "Start" });
  await go.press("Enter");
  await expect(page.getByRole("menuitem", { name: "More" })).toBeFocused();
  await expect(go).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(go).toBeFocused();
  await expect(go).toHaveAttribute("aria-expanded", "false");
  await go.click();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("region", { name: "w" })).toBeFocused();
  await expect(page.getByRole("menu")).toHaveCount(0);
  await go.click();
  const more = page.getByRole("menuitem", { name: "More" }), item = page.getByRole("menuitem", { name: "Window" });
  await more.hover();
  await expect(item).toHaveCount(0); // not at once
  await expect(item).toBeVisible();
  const [a, b] = [await more.boundingBox(), await item.boundingBox()];
  expect(b.x).toBeGreaterThan(a.x + a.width - 8); // beside the menu, on the same height
  expect(Math.abs(b.y - a.y)).toBeLessThan(8);
  await go.click();
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(page.locator(".d95-clock")).toHaveText(/^\d\d:\d\d$/);
});

test("tabs: arrow keys, Home, End, and Tab goes into the page", async ({ page }) => {
  await show(page, `<div class="d95-tabs" data-label="Settings"><section data-tab="One"><p>first</p></section><section data-tab="Two" data-selected><button id="b">second</button></section><section data-tab="Three"><p>third</p></section></div>`, { mode: "plain" });
  const tab = (name) => page.getByRole("tab", { name });
  await expect(tab("Two")).toHaveAttribute("aria-selected", "true");
  await tab("Two").focus();
  await page.keyboard.press("ArrowRight");
  await expect(tab("Three")).toBeFocused();
  await expect(page.getByRole("tabpanel", { name: "Three" })).toContainText("third");
  await page.keyboard.press("ArrowRight");
  await expect(tab("One")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("tabpanel", { name: "One" })).toBeFocused(); // a page without a button can be read with the keys
  await tab("One").press("End");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Tab");
  expect(await focused(page)).toBe("b");
});

test("list: keys, letters, value and events", async ({ page }) => {
  await show(page, `<ul class="d95-list" data-label="Cities" id="l" style="max-height:80px">${["Berlin", "Lublin", "Lviv", "Oslo", "Paris", "Rome", "Tampere", "Warsaw"].map((c) => `<li>${c}</li>`).join("")}</ul>`, { mode: "plain" });
  await page.evaluate(() => { window.got = []; for (const t of ["change", "d95:pick"]) document.addEventListener(t, (e) => window.got.push(`${t} ${e.target.dataset.value}`)); });
  const list = page.getByRole("listbox", { name: "Cities" }), option = (name) => page.getByRole("option", { name });
  await list.focus();
  for (const k of ["ArrowDown", "l", "l", "End", "Enter"]) await page.keyboard.press(k);
  expect(await page.evaluate(() => window.got)).toEqual(["change Berlin", "change Lublin", "change Lviv", "change Warsaw", "d95:pick Warsaw"]);
  await expect(option("Warsaw")).toHaveAttribute("aria-selected", "true");
  expect(await list.getAttribute("aria-activedescendant")).toBe(await option("Warsaw").getAttribute("id"));
  await expect(option("Warsaw")).toBeInViewport({ ratio: 0.9 });
  await option("Tampere").click();
  await expect(page.locator("[aria-selected=true]")).toHaveCount(1);
});

test("tooltip: waits for the mouse, comes at once with the keyboard, Escape hides it", async ({ page }) => {
  await show(page, `<p style="padding:40px"><button data-tip="Prints the page" id="a">Print</button> <button id="b">Other</button></p>`, { mode: "plain" });
  const tip = page.getByRole("tooltip"), button = page.locator("#a");
  await button.hover();
  await expect(tip).toHaveCount(0);
  await expect(tip).toHaveText("Prints the page");
  await expect(button).toHaveAccessibleDescription("Prints the page");
  await tip.hover(); // it stays while somebody reads it with the pointer
  await page.waitForTimeout(250);
  await expect(tip).toBeVisible();
  await page.locator("#b").hover();
  await expect(tip).toHaveCount(0);
  await page.locator("#b").focus();
  await page.keyboard.press("Shift+Tab");
  await expect(tip).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(tip).toHaveCount(0);
});

test("dialog: keeps the focus, answers, Escape gives null", async ({ page }) => {
  await show(page, `<section class="d95-window" id="w"><h2>w</h2><button id="ask">ask</button></section>`);
  await page.evaluate(() => { document.getElementById("ask").addEventListener("click", async () => { window.answer = "open"; window.answer = await Desktop95.dialog({ title: "Disk", text: "Delete 3 files?", icon: "warning", buttons: ["Yes", "No"] }); }); });
  await page.locator("#ask").press("Enter");
  const dialog = page.getByRole("alertdialog", { name: "Disk" });
  await expect(dialog).toHaveAccessibleDescription("Delete 3 files?");
  await expect(page.getByRole("banner")).toHaveCount(0); // the title bar of a dialog is not the header of the page
  await expect(dialog.getByRole("button", { name: "Yes" })).toBeFocused();
  const seen = new Set();
  for (let i = 0; i < 6; i++) { await page.keyboard.press("Tab"); seen.add(await page.evaluate(() => (document.activeElement.closest("dialog") ? "dialog" : document.activeElement.tagName))); }
  expect([...seen].filter((s) => !["dialog", "BODY"].includes(s))).toEqual([]); // the browser itself is between the last and the first
  await dialog.getByRole("button", { name: "No" }).click();
  await expect.poll(() => page.evaluate(() => window.answer)).toBe("No");
  await expect(page.locator("#ask")).toBeFocused();
  await page.locator("#ask").press("Enter");
  await page.keyboard.press("Escape");
  await expect.poll(() => page.evaluate(() => window.answer)).toBe(null);
  await expect(page.locator("dialog")).toHaveCount(0);
});

test("a dialog written in the HTML opens by its link and moves by its title", async ({ page }) => {
  await show(page, `<ul class="d95-icons"><li><a href="#d">open</a></li></ul><dialog class="d95-window" id="d"><h2>Terms</h2><p>Text</p></dialog>`);
  await page.getByRole("link", { name: "open" }).click();
  const d = page.getByRole("dialog", { name: "Terms" }), at = await d.boundingBox();
  await page.mouse.move(at.x + 30, at.y + 10);
  await page.mouse.down();
  await page.mouse.move(at.x + 130, at.y + 60);
  await page.mouse.up();
  const now = await d.boundingBox();
  expect([Math.round(now.x - at.x), Math.round(now.y - at.y)]).toEqual([100, 50]);
  await page.getByRole("button", { name: "Close Terms" }).click();
  await expect(d).toBeHidden();
});

test("film: play, pause, position, time, full screen", async ({ page }) => {
  await show(page, `<section class="d95-window" id="w" data-w="500"><h2>w</h2><figure class="d95-player"><video src="/demo/media/spheres.mp4" width="960" height="540" controls muted playsinline preload="metadata" aria-label="Balls"></video></figure></section>`);
  const video = page.locator("video"), track = page.getByRole("slider", { name: "Position" });
  expect(await video.evaluate((v) => v.controls)).toBe(false);
  await expect(page.locator(".d95-play output")).toHaveText("0:00 / 0:08");
  await page.getByRole("button", { name: "Play" }).click();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await expect.poll(() => video.evaluate((v) => v.currentTime)).toBeGreaterThan(0.1);
  await page.getByRole("button", { name: "Pause" }).click();
  expect(await video.evaluate((v) => v.paused)).toBe(true);
  await track.fill("500");
  await expect.poll(() => video.evaluate((v) => Math.round(v.currentTime))).toBe(4);
  await expect(track).toHaveAttribute("aria-valuetext", "0:04 of 0:08");
  await page.getByRole("button", { name: "Back to the beginning" }).click();
  await expect.poll(() => video.evaluate((v) => v.currentTime)).toBe(0);
  await expect(page.getByRole("button", { name: "Sound" })).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByRole("button", { name: "Full screen" })).toBeVisible();
});

test("photos: a click shows the large one, the arrow keys go on, Escape returns to the last one", async ({ page }) => {
  await show(page, `<section class="d95-window" id="w" data-w="500"><h2>w</h2><ul class="d95-photos" data-label="Balls">${["noon", "evening", "night"].map((n) => `<li><a href="/demo/media/${n}.webp"><img src="/demo/media/${n}-small.webp" width="400" height="300" alt="${n}"></a></li>`).join("")}</ul></section>`);
  await page.getByRole("link", { name: "noon" }).click();
  const viewer = page.getByRole("dialog", { name: "Balls" }), picture = viewer.getByRole("img");
  await expect(picture).toHaveAttribute("src", /noon\.webp$/);
  await page.keyboard.press("ArrowRight");
  await expect(picture).toHaveAttribute("src", /evening\.webp$/);
  await expect(viewer.getByRole("status")).toHaveText("2 of 3");
  await viewer.getByRole("button", { name: "Previous picture" }).click();
  await viewer.getByRole("button", { name: "Previous picture" }).click();
  await expect(picture).toHaveAttribute("src", /night\.webp$/);
  await expect.poll(() => picture.evaluate((i) => i.naturalWidth)).toBe(1280);
  await page.keyboard.press("Escape");
  await expect(viewer).toHaveCount(0);
  await expect(page.getByRole("link", { name: "night" })).toBeFocused();
});

test("upgrade() makes widgets that come later work, and only once", async ({ page }) => {
  await show(page, `<div id="home"></div>`, { mode: "plain" });
  await page.evaluate(() => { const h = document.getElementById("home"); h.innerHTML = '<div class="d95-tabs" data-label="T"><p data-tab="A">a</p><p data-tab="B">b</p></div>'; Desktop95.upgrade(h); Desktop95.upgrade(h); });
  await expect(page.getByRole("tab")).toHaveCount(2);
});
