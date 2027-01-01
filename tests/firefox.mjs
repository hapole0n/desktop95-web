// A short test in Firefox. It talks to geckodriver directly, without a package. The long tests run in Chromium.
// node tests/firefox.mjs      GECKODRIVER, FIREFOX: paths of the programs, SHOTS: a folder for pictures
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { pathToFileURL } from "node:url";
import { serve } from "../tools/serve.mjs";

const free = () => new Promise((done) => { const s = createServer().listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => done(port)); }); });
const port = await free(), driver = spawn(process.env.GECKODRIVER || "geckodriver", ["--port", String(port), "--log", "error"], { stdio: ["ignore", "ignore", "inherit"] });
const call = async (method, path, body) => {
  const r = await fetch(`http://127.0.0.1:${port}${path}`, { method, body: body && JSON.stringify(body), headers: { "content-type": "application/json" } }), { value } = await r.json();
  if (!r.ok) throw new Error(`${path}: ${value.message}`);
  return value;
};
const server = await serve();
let session;
try {
  for (let i = 0; ; i++) { try { if ((await call("GET", "/status")).ready) break; } catch { /* not yet */ } if (i > 100) throw new Error("geckodriver does not answer"); await new Promise((r) => setTimeout(r, 100)); }
  const made = await call("POST", "/session", { capabilities: { alwaysMatch: { "moz:firefoxOptions": { args: ["-headless", "--width=1280", "--height=820"], ...(process.env.FIREFOX && { binary: process.env.FIREFOX }) } } } });
  session = `/session/${made.sessionId}`;
  const run = (f, ...args) => call("POST", `${session}/execute/async`, { script: `const done = arguments[arguments.length - 1]; Promise.resolve((${f})(...arguments)).then(done, (e) => done({ failed: String(e) }));`, args });
  const go = async (url) => { await call("POST", `${session}/url`, { url }); await run(() => new Promise((r) => { const t = setInterval(() => { if (document.querySelector("[data-ready]")) { clearInterval(t); document.fonts.ready.then(() => setTimeout(r, 150)); } }, 20); })); };
  const point = (...steps) => call("POST", `${session}/actions`, { actions: [{ type: "pointer", id: "mouse", parameters: { pointerType: "mouse" }, actions: steps.map(([type, x, y]) => (type === "pointerMove" ? { type, x, y, duration: 60 } : { type, button: 0 })) }] });
  const keys = (...list) => call("POST", `${session}/actions`, { actions: [{ type: "key", id: "keys", actions: list.flatMap((value) => [{ type: "keyDown", value }, { type: "keyUp", value }]) }] });
  const shot = async (name) => { if (!process.env.SHOTS) return; mkdirSync(process.env.SHOTS, { recursive: true }); writeFileSync(`${process.env.SHOTS}/${name}.png`, Buffer.from(await call("GET", `${session}/screenshot`), "base64")); };
  const box = (css) => run((c) => { const r = document.querySelector(c).getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); }, css);
  const [DOWN, RIGHT, ENTER, ESCAPE] = ["\uE015", "\uE014", "\uE007", "\uE00C"];

  await go(pathToFileURL(new URL("../hello.html", import.meta.url).pathname).href); // as after a double click
  const [x, y, w, h] = await box("#hello");
  await point(["pointerMove", x + 60, y + 10], ["pointerDown"], ["pointerMove", x + 120, y + 60], ["pointerMove", x + 160, y + 90], ["pointerUp"]);
  assert.deepEqual(await box("#hello"), [x + 100, y + 80, w, h], "the window moves with the mouse and keeps its size");
  await run(() => document.querySelector("#hello .d95-sys").focus());
  await keys(ENTER, "m", ENTER, RIGHT, DOWN, ENTER);
  assert.deepEqual(await box("#hello"), [x + 110, y + 90, w, h], "and with the keys");
  await run(() => document.querySelector("#hello-close").click());
  assert.equal(await run(() => document.activeElement.textContent.trim()), "hello.txt", "the focus returns to the shortcut");
  await shot("hello");

  await go(`${server.url}index.html`);
  for (const id of await run(() => Desktop95.desks[0].wins.map((v) => v.id))) {
    await run((i) => { for (const v of [...Desktop95.desks[0].wins]) if (v.state === "open") v.close(); Desktop95.open(i); return new Promise((r) => setTimeout(r, 250)); }, id);
    const [left, top, wide, high] = await box(`#${id}`);
    assert.ok(left >= 0 && top >= 0 && wide >= 160 && high >= 60, `${id} is on the desktop: ${[left, top, wide, high]}`);
    await shot(`demo-${id}`);
  }
  await run(() => document.querySelector(".d95-go").click());
  assert.equal(await run(() => document.activeElement.getAttribute("role")), "menuitem", "the start menu opens with the focus on its first line");
  await shot("start");
  await keys(ESCAPE);
  assert.ok(await run(() => document.activeElement.matches(".d95-go")), "Escape gives the focus back to the button");
  await run(() => { window.said = Desktop95.dialog({ title: "Disk", text: "Print anyway?", icon: "warning", buttons: ["Print", "Cancel"] }); });
  await shot("dialog");
  await keys(ENTER);
  assert.equal(await run(() => window.said), "Print", "a dialog answers");

  await go(`${server.url}examples/page.html`);
  assert.equal(await run(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0, "nothing to scroll sideways");
  await shot("page");
  await run(() => { document.documentElement.style.scrollBehavior = "auto"; document.querySelector('.d95-tasks a[href="#photos"]').click(); return new Promise((r) => setTimeout(r, 400)); });
  assert.equal(await run(() => document.querySelector(".d95-window.is-active").id), "photos", "the taskbar leads to the section");
  await run(() => document.querySelector("#photos-maximize").click());
  const [, , full] = await box("#photos");
  assert.equal(full, await run(() => innerWidth), "a section fills the screen");
  await shot("page-full");
  await keys(ESCAPE);
  assert.equal(await run(() => document.querySelectorAll(".is-max").length), 0, "and Escape brings it back");
  console.log(`Firefox ${made.capabilities.browserVersion}: first window, ${await run(() => document.querySelectorAll(".d95-window").length)} sections, demo, start menu and dialog work`);
} finally {
  if (session) await call("DELETE", session).catch(() => {});
  driver.kill();
  server.close();
}
