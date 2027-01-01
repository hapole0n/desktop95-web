/* The demo page: shows the HTML of every part beside it, before desktop95.js touches it. Not needed for your own page. */
(() => {
"use strict";
const $ = (id) => document.getElementById(id);
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };

/** Takes the common spaces away from the beginning of the lines. */
const tidy = (html) => {
  const lines = html.replace(/^\s*\n|\s+$/g, "").split("\n"), edge = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
  return lines.map((l) => l.slice(edge)).join("\n").replace(/(?<! alt)=""/g, "");
};
const paint = (code) => { // tags in colour, everything as text and never as HTML
  const out = document.createDocumentFragment();
  for (const part of code.split(/(<\/?[\w-]+|\/?>)/)) if (/^(<\/?[\w-]+|\/?>)$/.test(part)) { const b = document.createElement("b"); b.textContent = part; out.append(b); } else out.append(part);
  return out;
};

for (const box of document.querySelectorAll("[data-sample]")) {
  const html = tidy(box.innerHTML), live = document.createElement("div"), code = document.createElement("pre"), copy = document.createElement("button"), pair = document.createElement("div"), name = document.createElement("p");
  live.className = "demo-live"; pair.className = "demo-pair"; name.className = "demo-title"; code.className = "d95-paper demo-code";
  live.append(...box.childNodes);
  name.append(box.dataset.sample, copy);
  code.append(paint(html));
  code.tabIndex = 0;
  code.setAttribute("role", "group");
  code.setAttribute("aria-label", `Code: ${box.dataset.sample}`);
  copy.type = "button";
  copy.textContent = "Copy";
  copy.setAttribute("aria-label", `Copy the code: ${box.dataset.sample}`);
  copy.addEventListener("click", async () => { try { await navigator.clipboard.writeText(html); copy.textContent = "Copied"; } catch { getSelection().selectAllChildren(code); copy.textContent = "Selected"; } setTimeout(() => { copy.textContent = "Copy"; }, 1500); });
  pair.append(live, code);
  box.append(name, pair);
}

/* Menus and Film have no room for their code: a button opens it in a window of its own. */
for (const b of document.querySelectorAll("[data-code]")) {
  const id = b.dataset.code, title = $(id).querySelector("h2").textContent, html = tidy(`\n${$(id).outerHTML}`);
  b.addEventListener("click", () => {
    const code = document.createElement("pre");
    code.className = "d95-paper demo-code";
    code.style.maxHeight = "none"; // one scroll bar, that of the window, which the keyboard reaches by itself
    code.append(paint(html));
    Desktop95.open({ id: `${id}-code`, title: `Code of ${title}`, icon: "icons/term-16.png", body: code, x: 120, y: 60, w: 560, h: html.split("\n").length > 16 ? 360 : undefined });
  });
}

/* colours */
const SCHEMES = { "": "System", classic: "Classic", forest: "Forest", plum: "Plum", sand: "Sand", night: "Night" };
const choose = (name) => {
  Desktop95.scheme(name);
  store.set("d95-demo-scheme", name);
  for (const b of $("schemes").children) b.setAttribute("aria-pressed", String(b.value === name));
  for (const b of $("scheme-menu").querySelectorAll("button")) b.setAttribute("aria-checked", String(b.value === name));
  $("scheme-code").replaceChildren(paint(name ? `<html class="d95" data-scheme="${name}">` : '<html class="d95">'));
};
for (const [value, text] of Object.entries(SCHEMES)) {
  const card = document.createElement("button"), item = document.createElement("button"), li = document.createElement("li");
  card.value = item.value = value;
  card.type = item.type = "button";
  card.innerHTML = '<span aria-hidden="true"><span></span></span>';
  card.firstChild.className = "d95";
  if (value) card.firstChild.dataset.scheme = value;
  card.append(text);
  item.textContent = text;
  item.dataset.group = "scheme";
  item.dataset.check = value ? "off" : "on";
  for (const b of [card, item]) b.addEventListener("click", () => choose(value));
  $("schemes").append(card);
  li.append(item);
  $("scheme-menu").append(li);
}

/* pixel letters */
const letters = (on) => { $("letters").disabled = !on; $("pixel").setAttribute("aria-checked", String(on)); store.set("d95-demo-letters", on ? "" : "smooth"); };
$("pixel").addEventListener("click", () => letters($("pixel").getAttribute("aria-checked") === "true"));

/* notes.txt: a small program behind the menu */
const note = $("note");
let saved = note.value;
const state = () => { $("note-state").textContent = note.value === saved ? "saved" : "changed"; $("note-count").textContent = `${note.value.length} letters`; };
const act = {
  new() { note.value = saved = ""; state(); note.focus(); },
  save() { saved = note.value; state(); },
  close() { Desktop95.desks[0].find("menus").close(); },
  wrap(b) { note.classList.toggle("long", b.getAttribute("aria-checked") !== "true"); },
  small() { note.classList.remove("large"); }, large() { note.classList.add("large"); },
  about() { Desktop95.dialog({ title: "About notes", text: "A window with a menu bar, a toolbar and a status bar.\nThe program behind it has 24 lines." }); },
};
note.addEventListener("input", state);
$("menus").addEventListener("click", (e) => { const b = e.target.closest("[data-note]"); if (b) act[b.dataset.note](b); });
$("menus").addEventListener("d95:close", async (e) => {
  if (note.value === saved) return;
  e.preventDefault();
  const answer = await Desktop95.dialog({ title: "notes.txt", text: "The text has changed.\nKeep the changes?", icon: "warning", buttons: ["Yes", "No", "Cancel"] });
  if (!answer || answer === "Cancel") return;
  if (answer === "No") note.value = saved; else saved = note.value;
  state();
  e.detail.close();
});
state();

/* dialogs */
const ASK = {
  info: { title: "Printer", text: "The printer is ready.", icon: "info" },
  question: { title: "Paper", text: "Is there paper in the printer?", icon: "question", buttons: ["Yes", "No"] },
  warning: { title: "Disk", text: "Only 1 MB is free.\nPrint anyway?", icon: "warning", buttons: ["Print", "Cancel"] },
  error: { title: "Printer", text: "The printer does not answer.", icon: "error", buttons: ["Try again", "Cancel"] },
};
const show = (kind) => { const { title, text, icon, buttons } = ASK[kind]; $("ask-code").textContent = `const answer = await Desktop95.dialog({\n  title: ${JSON.stringify(title)},\n  text: ${JSON.stringify(text)},\n  icon: ${JSON.stringify(icon)},${buttons ? `\n  buttons: ${JSON.stringify(buttons)},` : ""}\n});`; };
$("asks").addEventListener("click", async (e) => { const k = e.target.dataset.ask; if (!k) return; show(k); $("answer").textContent = String(await Desktop95.dialog(ASK[k])); });
show("question");

/* start menu */
$("off").addEventListener("click", () => { for (const w of [...Desktop95.desks[0].wins]) w.close(); });
document.addEventListener("d95:ready", () => {
  choose(store.get("d95-demo-scheme") ?? "");
  letters(store.get("d95-demo-letters") !== "smooth");
});
})();
