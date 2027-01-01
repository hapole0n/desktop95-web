/* desktop95-web 0.1.0, MIT licence, https://github.com/hapole0n/desktop95-web
   Windows, taskbar, menus, tabs, lists, dialogs, films and photos for desktop95.css. No dependency.
   A classic script on purpose: <script defer src="desktop95.js"> also works when the page is opened with a double click.
   For import there is desktop95.mjs. Everything public is in the global object Desktop95, see the end of the file.

   words and small helpers   menus   tabs, lists, shortcuts, tooltips   frame of a window   window of a desktop   desktop
   section of a page   page   questions   films and photos   start */
(() => {
"use strict";
if (globalThis.Desktop95) return;

/* ---------- words and small helpers ---------- */
/** The language comes from the nearest lang attribute. More languages: Desktop95.words.de = { ... }, missing words are English. */
const WORDS = {
  en: {
    taskbar: "Taskbar", windows: "Open windows", sections: "Sections", start: "Start", menu: "Window menu", restore: "Restore", move: "Move", size: "Size", minimize: "Minimize", maximize: "Maximize", close: "Close",
    closed: "closed", minimized: "minimized", steer: "Arrow keys, with Shift in small steps. Enter keeps, Escape takes it back.", ok: "OK",
    play: "Play", pause: "Pause", stop: "Back to the beginning", sound: "Sound", full: "Full screen", position: "Position", previous: "Previous picture", next: "Next picture", of: "of",
  },
  pl: {
    taskbar: "Pasek zadań", windows: "Otwarte okna", sections: "Sekcje", start: "Start", menu: "Menu okna", restore: "Przywróć", move: "Przenieś", size: "Rozmiar", minimize: "Minimalizuj", maximize: "Maksymalizuj", close: "Zamknij",
    closed: "zamknięte", minimized: "zminimalizowane", steer: "Strzałki, z klawiszem Shift o mały krok. Enter zatwierdza, Escape cofa.", ok: "OK",
    play: "Odtwórz", pause: "Pauza", stop: "Do początku", sound: "Dźwięk", full: "Pełny ekran", position: "Pozycja", previous: "Poprzednie zdjęcie", next: "Następne zdjęcie", of: "z",
  },
};
const word = (node, key) => (WORDS[(node.closest("[lang]")?.lang || "en").slice(0, 2)] ?? WORDS.en)[key] ?? WORDS.en[key];

/** make("button", { class: "x", onclick: f }, "text") */
const make = (tag, props = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith("on")) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? "" : v);
  }
  n.append(...kids.flat().filter((x) => x !== undefined && x !== null && x !== false));
  return n;
};
let count = 0;
const idOf = (node, name = "d95") => (node.id ||= `${name}-${++count}`);
const within = (v, lo, hi) => Math.max(lo, Math.min(v, Math.max(lo, hi)));
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const svg = (w, h, inner) => { const t = document.createElement("template"); t.innerHTML = `<svg viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" aria-hidden="true" focusable="false">${inner}</svg>`; return t.content.firstChild; };
const HEADING = ":scope > :is(h1, h2, h3)";

/** Signs on the buttons, 16 x 14 pixels. */
const SIGNS = {
  window: "M1 1h14v12H1zM2 4v8h12V4z", minimize: "M4 9h6v2H4z", maximize: "M3 2h9v9H3zM4 4v6h7V4z", restore: "M5 2h6v6H9v3H3V5h2zM6 4v1h3v2h1V4zM4 7v3h4V7z",
  close: "M4 3h2v1h1v1h1V4h1V3h2v1h-1v1H9v1H8v1h1v1h1v1h1v1H9V9H8V8H7v1H6v1H4V9h1V8h1V7h1V6H6V5H5V4H4z",
  play: "M5 2h1v1h1v1h1v1h1v1h1v2H9v1H8v1H7v1H6v1H5z", pause: "M4 3h3v8H4zM9 3h3v8H9z", stop: "M4 3h2v8H4zM11 3h1v8h-1v-1h-1V9H9V8H8V6h1V5h1V4h1z",
  sound: "M3 5h2V4h1V3h1V2h1v10H7v-1H6v-1H5V9H3zM10 5h1v4h-1zM12 3h1v8h-1z", mute: "M3 5h2V4h1V3h1V2h1v10H7v-1H6v-1H5V9H3zM10 5h1v1h1v1h1V6h1V5h1v1h-1v1h-1v1h1v1h1v1h-1V9h-1V8h-1v1h-1v1h-1V9h1V8h1V7h-1V6h-1z",
  full: "M2 2h4v1H3v3H2zM10 2h4v4h-1V3h-3zM2 8h1v3h3v1H2zM13 8h1v4h-4v-1h3z", previous: "M10 3v8H9v-1H8V9H7V8H6V6h1V5h1V4h1V3z", next: "M6 3h1v1h1v1h1v1h1v2H9v1H8v1H7v1H6z",
};
const sign = (name) => svg(16, 14, `<path fill="currentColor" fill-rule="evenodd" d="${SIGNS[name]}"/>`);
/** The three ridges in the corner of a window with a status bar. */
const ridges = () => svg(12, 12, [0, 4, 8].map((k) => [[0, "hilight"], [1, "shadow"], [2, "shadow"]].map(([d, c]) => {
  let p = "";
  for (let x = k + d; x < 12; x++) p += `M${x} ${11 - x + k + d}h1v1h-1z`;
  return `<path style="fill:var(--d95-${c})" d="${p}"/>`;
}).join("")).join(""));
const button = (home, name, onclick, props = {}) => make("button", { type: "button", "aria-label": word(home, name), "data-do": name, onclick, ...props }, sign(name));
const change = (b, name) => { b.setAttribute("aria-label", word(b, name)); b.replaceChildren(sign(name)); };

/** The next element whose text begins with this letter. */
const letter = (items, from, key) => {
  if (key.length !== 1 || key === " ") return undefined;
  return [...items.slice(from + 1), ...items.slice(0, from + 1)].find((n) => n.textContent.trim().toLowerCase().startsWith(key.toLowerCase()));
};
const plain = (e) => !e.ctrlKey && !e.altKey && !e.metaKey;

/* ---------- menus: one piece of code for the menu bar, the start menu and the menu of a window ---------- */
const itemsOf = (ul) => [...ul.children].map((li) => li.firstElementChild).filter((n) => n?.matches("button, a"));
const subOf = (item) => (item.nextElementSibling?.tagName === "UL" ? item.nextElementSibling : null);

class Menu {
  /** hide: a function that hides the whole menu. Without it the first level is a bar that stays. */
  constructor(ul, hide) {
    Object.assign(this, { ul, hide, bar: !hide });
    this.roles(ul, this.bar ? "menubar" : "menu");
    if (this.bar) itemsOf(ul)[0]?.setAttribute("tabindex", "0");
    ul.addEventListener("keydown", (e) => this.key(e));
    ul.addEventListener("click", (e) => this.click(e), true);
    ul.addEventListener("pointerover", (e) => { if (e.pointerType === "mouse") this.hover(e.target.closest("[role^=menuitem]")); });
    ul.addEventListener("focusin", (e) => { if (!ul.contains(e.relatedTarget)) this.before = e.relatedTarget; });
    ul.addEventListener("focusout", (e) => { if (!ul.contains(e.relatedTarget)) this.shut(false); });
  }

  roles(ul, role) {
    ul.setAttribute("role", role);
    for (const li of ul.children) {
      li.setAttribute("role", "none");
      const item = li.firstElementChild;
      if (!item?.matches("button, a")) continue;
      const { check, group } = item.dataset; // data-check="on" or "off": a mark in front, with data-group one of many
      if (check) item.setAttribute("aria-checked", String(check === "on"));
      item.setAttribute("role", check ? (group ? "menuitemradio" : "menuitemcheckbox") : "menuitem");
      item.tabIndex = -1;
      if (item.disabled) { item.disabled = false; item.setAttribute("aria-disabled", "true"); } // stays reachable, so that a screen reader can say it
      const sub = subOf(item);
      if (!sub) continue;
      item.setAttribute("aria-haspopup", "menu");
      item.setAttribute("aria-expanded", "false");
      sub.setAttribute("aria-label", item.textContent.trim());
      this.roles(sub, "menu");
    }
  }

  open(item, first) {
    const li = item.parentElement, sub = subOf(item), beside = this.level(item) === "menu";
    clearTimeout(this.wait);
    this.closeIn(li.parentElement);
    li.classList.remove("to-left", "to-top");
    li.classList.add("is-open");
    item.setAttribute("aria-expanded", "true");
    sub.style.left = "";
    const box = sub.getBoundingClientRect(), room = li.closest(".d95-desktop")?.getBoundingClientRect() ?? { right: innerWidth, bottom: innerHeight }, over = box.right - room.right;
    if (beside) { li.classList.toggle("to-left", over > 0); li.classList.toggle("to-top", box.bottom > room.bottom); }
    else if (over > 0) sub.style.left = `${-Math.ceil(over / (box.width / sub.offsetWidth))}px`;
    if (first) itemsOf(sub)[0]?.focus();
  }

  closeIn(ul) {
    for (const li of ul.querySelectorAll(".is-open")) { li.classList.remove("is-open"); li.firstElementChild.setAttribute("aria-expanded", "false"); }
  }

  /** back: the focus returns to where it was before the menu. */
  shut(back = true) {
    clearTimeout(this.wait);
    this.closeIn(this.ul);
    if (this.hide) this.hide(back); else if (back) { if (this.before?.isConnected) this.before.focus({ preventScroll: true }); else document.activeElement?.blur(); }
  }

  level(item) { return item.closest("ul").getAttribute("role"); }

  /** The line under the mouse is chosen at once, its submenu opens a moment later: a way across other lines does not close it. */
  hover(item) {
    const flat = item && this.level(item) === "menubar";
    if (!item || (flat && !this.ul.querySelector(".is-open")) || item.parentElement.classList.contains("is-open")) return;
    item.focus({ preventScroll: true });
    clearTimeout(this.wait);
    this.wait = setTimeout(() => { if (subOf(item)) this.open(item); else this.closeIn(item.closest("ul")); }, flat ? 0 : 300);
  }

  click(e) {
    const item = e.target.closest("[role^=menuitem]");
    if (!item) return;
    if (item.getAttribute("aria-disabled") === "true") { e.preventDefault(); e.stopPropagation(); return; }
    if (subOf(item)) {
      if (this.level(item) === "menubar" && e.detail && item.parentElement.classList.contains("is-open")) this.closeIn(this.ul); else this.open(item, !e.detail);
      return;
    }
    if (item.getAttribute("role") === "menuitemcheckbox") item.setAttribute("aria-checked", String(item.getAttribute("aria-checked") !== "true"));
    if (item.dataset.group) for (const n of this.ul.querySelectorAll("[data-group]")) if (n.dataset.group === item.dataset.group) n.setAttribute("aria-checked", String(n === item));
    this.shut(); // first the menu goes away and the focus returns, then the listener of the page runs
  }

  key(e) {
    const item = e.target.closest("[role^=menuitem]");
    if (!item || !plain(e)) return;
    const ul = item.closest("ul"), flat = this.level(item) === "menubar", list = itemsOf(ul), i = list.indexOf(item), above = ul.parentElement.firstElementChild, first = ul === this.ul;
    const at = (step) => list[(i + step + list.length) % list.length];
    const go = (n) => {
      const was = flat && ul.querySelector(".is-open");
      if (flat) for (const x of list) x.tabIndex = x === n ? 0 : -1;
      n.focus();
      if (was && subOf(n)) this.open(n);
    };
    const neighbour = (step) => { // from an open menu to the next one of the bar
      const bar = itemsOf(this.ul), n = bar[(bar.findIndex((x) => x.parentElement.contains(item)) + step + bar.length) % bar.length];
      for (const x of bar) x.tabIndex = x === n ? 0 : -1;
      if (subOf(n)) this.open(n, true); else { this.closeIn(this.ul); n.focus(); }
    };
    const up = () => { this.closeIn(above.closest("ul")); above.focus(); };
    const act = {
      ArrowDown: () => (flat ? subOf(item) && this.open(item, true) : go(at(1))),
      ArrowUp: () => (flat ? 0 : go(at(-1))),
      ArrowRight: () => (flat ? go(at(1)) : subOf(item) ? this.open(item, true) : this.bar && neighbour(1)),
      ArrowLeft: () => (flat ? go(at(-1)) : first ? 0 : this.level(above) === "menubar" ? neighbour(-1) : up()),
      Home: () => go(list[0]), End: () => go(list.at(-1)), " ": () => item.click(),
      Escape: () => (first ? this.shut() : up()),
    }[e.key];
    if (act) act(); else { const n = letter(list, i, e.key); if (!n) return; go(n); }
    e.preventDefault();
    e.stopPropagation();
  }
}

/** A menu that opens and closes: gives a function that shows it. opener() is the button it belongs to. */
function popup(ul, opener) {
  const hide = (back) => { if (ul.hidden) return; ul.hidden = true; opener().setAttribute("aria-expanded", "false"); if (back) opener().focus({ preventScroll: true }); };
  const menu = new Menu(ul, hide);
  let was = false; // open when the pointer went down on the button: the focus leaves the menu then, and closes it before the click comes
  document.addEventListener("pointerdown", (e) => { was = !ul.hidden && !!opener()?.contains(e.target); if (!was && !ul.contains(e.target)) hide(false); });
  ul.classList.add("d95-menu");
  ul.hidden = true;
  return () => {
    const close = was || !ul.hidden;
    was = false;
    if (close) { menu.shut(); return; }
    ul.hidden = false;
    opener().setAttribute("aria-expanded", "true");
    itemsOf(ul)[0]?.focus({ preventScroll: true });
  };
}

/** The start button and the clock. */
function taskbar(bar) {
  const ul = bar.querySelector(":scope > .d95-start");
  if (ul) {
    const text = ul.dataset.label || word(bar, "start"), go = make("button", { type: "button", class: "d95-go", "aria-haspopup": "menu", "aria-expanded": "false" }, ul.dataset.icon ? make("img", { src: ul.dataset.icon, alt: "" }) : sign("window"), text);
    ul.setAttribute("aria-label", text);
    bar.prepend(go);
    go.addEventListener("click", popup(ul, () => go));
  }
  const clocks = bar.querySelectorAll(".d95-clock"), tick = () => {
    const d = new Date(), time = [d.getHours(), d.getMinutes()].map((n) => String(n).padStart(2, "0")).join(":");
    for (const c of clocks) c.textContent = time;
    setTimeout(tick, 60000 - (d % 60000));
  };
  if (clocks.length) tick();
}

/* ---------- tabs, lists, shortcuts, tooltips ---------- */
function tabs(box) {
  const panels = [...box.children].filter((n) => n.dataset.tab !== undefined), bar = make("div", { role: "tablist", "aria-label": box.dataset.label });
  const show = (i, focus) => panels.forEach((p, k) => {
    const on = k === i, t = bar.children[k];
    p.hidden = !on;
    t.setAttribute("aria-selected", String(on));
    t.tabIndex = on ? 0 : -1;
    if (on && focus) t.focus();
  });
  panels.forEach((p, i) => {
    const t = make("button", { type: "button", role: "tab", id: `${idOf(p, "panel")}-tab`, "aria-controls": p.id, onclick: () => show(i, true) }, p.dataset.tab);
    p.setAttribute("role", "tabpanel");
    p.setAttribute("aria-labelledby", t.id);
    if (!p.querySelector("a, button, input, select, textarea")) p.tabIndex = 0;
    bar.append(t);
  });
  bar.addEventListener("keydown", (e) => {
    const i = [...bar.children].indexOf(document.activeElement), n = panels.length, to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: n - 1 }[e.key];
    if (to === undefined || !plain(e)) return;
    e.preventDefault();
    show((to + n) % n, true);
  });
  box.prepend(bar);
  show(Math.max(0, panels.findIndex((p) => p.hasAttribute("data-selected"))));
}

/** One choice of many. Events: change, and d95:pick after Enter or a double click. The value is in data-value of the list. */
function list(ul) {
  const items = () => [...ul.children], now = () => items().findIndex((n) => n.classList.contains("is-current"));
  const choose = (li, tell = true) => {
    for (const n of items()) { n.setAttribute("role", "option"); n.setAttribute("aria-selected", String(n === li)); n.classList.toggle("is-current", n === li); }
    if (!li) return;
    ul.setAttribute("aria-activedescendant", idOf(li, "option"));
    ul.dataset.value = li.dataset.value ?? li.textContent.trim();
    if (!tell) return;
    const a = li.getBoundingClientRect(), b = ul.getBoundingClientRect(), k = b.height / ul.offsetHeight || 1;
    if (a.top < b.top) ul.scrollTop -= (b.top - a.top) / k + 2; else if (a.bottom > b.bottom) ul.scrollTop += (a.bottom - b.bottom) / k + 2;
    ul.dispatchEvent(new Event("change", { bubbles: true }));
  };
  const pick = () => ul.dispatchEvent(new CustomEvent("d95:pick", { bubbles: true, detail: ul.dataset.value }));
  ul.setAttribute("role", "listbox");
  if (ul.dataset.label) ul.setAttribute("aria-label", ul.dataset.label);
  ul.tabIndex = 0;
  choose(items().find((n) => n.hasAttribute("data-selected")), false);
  ul.addEventListener("click", (e) => { const li = e.target.closest("li"); if (li?.parentElement === ul) choose(li); });
  ul.addEventListener("dblclick", pick);
  ul.addEventListener("keydown", (e) => {
    const all = items(), i = now(), page = Math.max(1, Math.floor(ul.clientHeight / (all[0]?.offsetHeight || 18)) - 1);
    if (!plain(e)) return;
    if (e.key === "Enter" && i >= 0) { pick(); return; }
    const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: all.length - 1, PageDown: i + page, PageUp: i - page }[e.key];
    const li = to === undefined ? letter(all, i, e.key) : all[within(to, 0, all.length - 1)];
    if (!li) return;
    e.preventDefault();
    choose(li);
  });
}

/** Text beside a picture gets an element of its own: only the name of a shortcut turns blue, and only the name on a button is cut. */
const wrap = (a) => { if (!a.querySelector("span")) a.append(make("span", {}, [...a.childNodes].filter((n) => n.nodeType === 3))); };

/** Shortcuts: arrow keys go to the nearest one in that direction, letters to the next name. */
function shortcuts(ul) {
  const all = [...ul.querySelectorAll("a")], at = (n) => { const r = n.getBoundingClientRect(); return [r.left, r.top]; };
  all.forEach(wrap);
  ul.addEventListener("keydown", (e) => {
    const me = e.target.closest("a"), way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!me || !plain(e)) return;
    if (!way) { letter(all, all.indexOf(me), e.key)?.focus(); return; }
    e.preventDefault();
    const [x, y] = at(me), [dx, dy] = way, far = ([, a, b]) => Math.abs(a) * (dx ? 1 : 4) + Math.abs(b) * (dy ? 1 : 4);
    all.map((n) => [n, at(n)[0] - x, at(n)[1] - y]).filter(([, a, b]) => a * dx + b * dy > 0).sort((a, b) => far(a) - far(b))[0]?.[0].focus();
  });
}

/** data-tip="text": with the mouse after half a second, with the keyboard at once. Escape takes it away. */
let tip, tipOf, tipTimer;
function hideTip() { clearTimeout(tipTimer); tip?.remove(); tipOf?.removeAttribute("aria-describedby"); tip = tipOf = undefined; }
function showTip(node) {
  if (tipOf === node) return;
  hideTip();
  const home = node.closest("dialog") || node.closest(".d95-desktop, .d95-page") || node.closest(".d95");
  if (!home) return;
  tipOf = node;
  tip = make("div", { class: "d95-tip", role: "tooltip" }, node.dataset.tip);
  home.append(tip);
  node.setAttribute("aria-describedby", idOf(tip, "tip"));
  const a = node.getBoundingClientRect(), r = home.getBoundingClientRect(), k = r.width / home.offsetWidth || 1, h = tip.offsetHeight * k;
  tip.style.left = within((a.left - r.left) / k + 6, 0, home.clientWidth - tip.offsetWidth - 2) + "px";
  tip.style.top = ((a.bottom + h + 2 > Math.min(innerHeight, r.bottom) ? a.top - h - 1 : a.bottom + 1) - r.top) / k + home.scrollTop + "px";
}
document.addEventListener("pointerover", (e) => {
  clearTimeout(tipTimer);
  if (tip?.contains(e.target)) return;
  const n = e.target.closest?.("[data-tip]");
  if (n && e.pointerType === "mouse") tipTimer = setTimeout(showTip, 500, n); else if (tip) tipTimer = setTimeout(hideTip, 150);
});
document.addEventListener("focusin", (e) => { if (e.target.matches("[data-tip]:focus-visible")) showTip(e.target); else hideTip(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") hideTip(); });
document.addEventListener("pointerdown", hideTip);

/* ---------- frame: what the windows of a desktop, the sections of a page and the dialogs have in common ---------- */
class Frame {
  constructor(home, node, buttons, sys) {
    Object.assign(this, { home, node, max: false, id: idOf(node, "window"), heading: node.querySelector(HEADING) || make("h2", {}, node.id) });
    const picture = this.heading.querySelector("img"), b = this.buttons = {}, title = idOf(this.heading, "title");
    this.icon = picture?.getAttribute("src");
    if (picture) Object.assign(picture, { alt: "", draggable: false });
    for (const [name, act] of Object.entries(buttons)) { b[name] = button(home.root, name, act, { id: `${this.id}-${name}` }); b[name].setAttribute("aria-labelledby", `${b[name].id} ${title}`); } // "Close hello.txt"
    if (sys) this.sys = make("button", { type: "button", class: "d95-sys", id: `${this.id}-menu`, "aria-label": word(home.root, "menu"), "aria-labelledby": `${this.id}-menu ${title}`, "aria-haspopup": "menu", "aria-expanded": "false" }, picture || sign("window"));
    this.head = make("header", { class: "d95-title", role: node.tagName === "DIALOG" && "none" }, this.sys || picture, this.heading, make("span", { class: "d95-buttons" }, Object.values(b)));
    const kids = [...node.childNodes].filter((n) => n !== this.heading), part = (css) => kids.filter((n) => n.matches?.(css));
    this.body = part(".d95-body")[0];
    if (this.body) node.prepend(this.head); // nothing of the content moves: films, frames and the place of the page stay as they are
    else {
      const top = part(".d95-menubar, .d95-toolbar"), end = part(".d95-status");
      this.body = make("div", { class: "d95-body" }, kids.filter((n) => !top.includes(n) && !end.includes(n)));
      node.replaceChildren(this.head, ...top, this.body, ...end);
    }
    node.classList.add("d95-window");
    node.setAttribute("aria-labelledby", title);
    if (node.tagName !== "DIALOG") { node.setAttribute("role", "region"); node.tabIndex = -1; }
    for (const t of ["load", "toggle"]) node.addEventListener(t, () => this.overflow(), true); // a picture has arrived, a branch of a tree was opened
    upgrade(node);
  }

  get title() { return this.heading.textContent; }
  set title(text) { this.heading.textContent = text; if (this.task) this.task.lastChild.textContent = text; }
  tell(name, cancelable = false) { return this.node.dispatchEvent(new CustomEvent("d95:" + name, { bubbles: true, cancelable, detail: this })); }

  /** A part that scrolls has to be reachable with Tab. */
  overflow() {
    const b = this.body, long = getComputedStyle(b).overflowY !== "visible" && (b.scrollHeight > b.clientHeight + 1 || b.scrollWidth > b.clientWidth + 1);
    if (long === this.long) return;
    this.long = long;
    if (long) { b.tabIndex = 0; b.setAttribute("role", "group"); b.setAttribute("aria-labelledby", this.heading.id); } else for (const a of ["tabindex", "role", "aria-labelledby"]) b.removeAttribute(a);
  }
}

/* ---------- window of a desktop ---------- */
class Win extends Frame {
  constructor(home, node) {
    const dialog = node.tagName === "DIALOG", fixed = node.hasAttribute("data-fixed"), d = node.dataset, n = (k) => (d[k] === undefined ? undefined : +d[k]);
    super(home, node, { ...(!dialog && { minimize: () => this.minimize() }), ...(!dialog && !fixed && { maximize: () => this.maximize() }), close: () => this.close() }, !dialog);
    Object.assign(this, { fixed, dialog, state: "closed", box: { x: n("x"), y: n("y"), w: n("w"), h: n("h") } });
    this.drag(this.head, (s, dx, dy) => ({ x: s.x + dx, y: s.y + dy }));
    if (dialog) { node.addEventListener("pointerdown", (e) => { if (e.target === node) this.blink(e); }); return; }
    for (const way of ["e", "s", "se"]) {
      const g = make("span", { class: "d95-grip", "data-way": way }, way === "se" && ridges());
      node.append(g);
      this.drag(g, (s, dx, dy) => ({ ...(way.includes("e") && { w: s.w + dx }), ...(way.includes("s") && { h: s.h + dy }) }));
    }
    this.sys.addEventListener("click", () => home.windowMenu(this));
    this.sys.addEventListener("dblclick", () => this.close());
    this.head.addEventListener("dblclick", (e) => { if (!e.target.closest("button")) this.maximize(); });
    node.addEventListener("pointerdown", () => { if (home.active !== this) home.activate(this); }, true);
    node.addEventListener("focusin", (e) => { if (home.active !== this) home.activate(this); if (e.target.matches(":focus-visible")) requestAnimationFrame(() => this.reach(e.target)); });
  }

  /** The keyboard never works outside of the desktop: a window that hangs over the edge comes back as far as needed. */
  reach(n) {
    if (n === this.node || this.max || this.home.phone) return;
    const a = this.home.area.getBoundingClientRect(), b = n.getBoundingClientRect(), k = this.home.scale, back = (lo, hi, from, to) => (hi > to ? to - hi : lo < from ? from - lo : 0) / k;
    const dx = back(b.left, b.right, a.left, a.right), dy = back(b.top, b.bottom, a.top, a.bottom);
    if (dx || dy) this.place({ x: this.box.x + dx, y: this.box.y + dy });
  }

  /** A click beside a dialog: its title blinks, so that everybody sees what waits for an answer. */
  blink({ clientX: x, clientY: y }) {
    const r = this.node.getBoundingClientRect();
    if ((x > r.left && x < r.right && y > r.top && y < r.bottom) || calm()) return;
    for (let i = 0; i < 6; i++) setTimeout(() => this.node.classList.toggle("is-idle", i % 2 === 0), i * 70);
  }

  size() { const n = this.node; return { x: this.box.x ?? n.offsetLeft, y: this.box.y ?? n.offsetTop, w: n.offsetWidth, h: n.offsetHeight }; }

  /** The box after a change. The title bar always stays within reach. */
  fit(step) {
    const { offsetWidth: W, offsetHeight: H } = this.home.area, b = { ...this.box, ...step };
    if (b.w !== undefined) b.w = Math.round(within(b.w, 160, W));
    if (b.h !== undefined) b.h = Math.round(within(b.h, 60, H));
    b.x = Math.round(within(b.x ?? 0, 60 - (b.w ?? this.node.offsetWidth), W - 60));
    b.y = Math.round(within(b.y ?? 0, 0, H - 22));
    return b;
  }

  /** place({ x, y, w, h }) moves and resizes, what is left out stays. */
  place(step) { this.box = this.fit(step); this.draw(this.node, this.box); }
  draw(node, { x, y, w, h }) {
    for (const [k, v] of Object.entries({ left: x, top: y, width: w, height: h })) node.style[k] = v === undefined ? "" : `${v}px`;
    node.style.maxWidth = w === undefined ? "" : "100%"; // 460 pixels are the limit only for a window without a width of its own
  }

  /** step(size at the beginning, dx, dy) gives the change. With data-drag="outline" only a frame moves until the button is released, as in 1995. */
  drag(handle, step) {
    handle.addEventListener("pointerdown", (e) => {
      if (e.button || e.target.closest("button") || this.max || this.home.phone) return;
      const k = this.home.scale, s = this.size(), n = this.node, [tx, ty] = (n.style.translate || "0px 0px").split(" ").map(parseFloat);
      const ghost = this.home.root.dataset.drag === "outline" && !this.dialog && make("div", { class: "d95-outline" });
      let last;
      const go = (v) => {
        const dx = (v.clientX - e.clientX) / k, dy = (v.clientY - e.clientY) / k;
        last = step(s, dx, dy);
        if (this.dialog) n.style.translate = `${tx + dx}px ${(ty || 0) + dy}px`;
        else if (ghost) { this.home.area.append(ghost); this.draw(ghost, { ...s, ...this.fit({ ...s, ...last }) }); } else this.place(last);
      };
      const stop = () => {
        handle.removeEventListener("pointermove", go);
        if (ghost) { ghost.remove(); if (last) this.place(last); }
        this.home.save();
      };
      handle.setPointerCapture(e.pointerId);
      handle.addEventListener("pointermove", go);
      handle.addEventListener("lostpointercapture", stop, { once: true });
    });
  }

  /** Move and Size in the menu of the window: arrow keys, or the pointer without holding a button down. */
  steer(what) {
    const { home, node } = this, was = { ...this.box }, s = this.size(), root = home.root;
    let from;
    const add = (dx, dy, o = this.size()) => this.place(what === "move" ? { x: o.x + dx, y: o.y + dy } : { w: o.w + dx, h: o.h + dy });
    const end = (keep) => {
      node.classList.remove("is-moving");
      for (const [t, f] of Object.entries(on)) root.removeEventListener(t, f, true);
      node.removeEventListener("focusout", leave);
      if (!keep) { this.box = was; this.draw(node, was); }
      home.save();
    };
    const leave = () => end(true);
    const on = {
      keydown: (e) => {
        const d = e.shiftKey ? 1 : 10, a = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d] }[e.key];
        if (a) add(...a); else if (e.key === "Enter" || e.key === "Escape") end(e.key === "Enter"); else return;
        e.preventDefault();
        e.stopPropagation();
      },
      pointermove: (e) => { from ??= [e.clientX, e.clientY]; add((e.clientX - from[0]) / home.scale, (e.clientY - from[1]) / home.scale, s); },
      pointerdown: (e) => { // a finger has no path before it touches: the window comes to the place that was touched
        e.preventDefault();
        e.stopPropagation();
        const r = home.area.getBoundingClientRect(), x = (e.clientX - r.left) / home.scale, y = (e.clientY - r.top) / home.scale;
        if (e.pointerType === "touch") this.place(what === "move" ? { x: x - 20, y: y - 9 } : { w: x - s.x, h: y - s.y });
        end(true);
      },
    };
    node.focus({ preventScroll: true });
    node.classList.add("is-moving");
    home.say(word(root, "steer"));
    for (const [t, f] of Object.entries(on)) root.addEventListener(t, f, true);
    node.addEventListener("focusout", leave);
  }

  /** calm: the window comes without taking the focus. from: what opened it, the focus returns there. */
  open({ calm: quiet = false, from = document.activeElement } = {}) {
    const { home, node } = this, was = this.state;
    if (this.dialog) { if (!node.open) node.showModal(); return this; }
    if (!quiet && !node.contains(from)) this.from = from;
    node.hidden = false;
    this.state = "open";
    if (was === "closed") {
      this.task = make("button", { type: "button", "aria-pressed": "false", onclick: () => (home.active === this ? this.minimize() : this.open()) }, this.icon && make("img", { src: this.icon, alt: "" }), make("span", {}, this.title));
      home.tasks.append(this.task);
      if (!this.placed) { this.placed = true; home.lay(this); }
    }
    home.activate(this);
    if (!quiet) (node.querySelector("[autofocus]") || node).focus({ preventScroll: true });
    if (was !== "open") {
      if (!quiet) home.fly(was === "closed" ? this.from : this.task, node);
      this.overflow();
      this.tell("open");
    }
    home.save();
    return this;
  }

  minimize() {
    if (this.state !== "open") return;
    this.home.fly(this.node, this.task);
    this.leave("minimized", this.task);
    this.tell("minimize");
  }

  /** The event d95:close can be stopped with preventDefault(), for example while a text is not saved. */
  close() {
    if (this.dialog) { this.node.close(); return true; }
    if (this.state === "closed" || !this.tell("close", true)) return false;
    this.task.remove();
    this.leave("closed", this.from);
    return true;
  }

  leave(state, back) {
    this.node.hidden = true;
    this.state = state;
    this.home.say(`${this.title} ${word(this.home.root, state)}`);
    this.home.next(back);
    this.home.save();
  }

  maximize(on = !this.max) {
    if (this.fixed) return;
    this.max = on;
    change(this.buttons.maximize, on ? "restore" : "maximize");
    this.home.cover();
    this.overflow();
    this.home.save();
  }
}

/* ---------- desktop ---------- */
class Desk {
  constructor(root) {
    Object.assign(this, { root, wins: [], z: 10, active: null });
    if (!root.closest(".d95")) root.classList.add("d95");
    const w = (k) => word(root, k), nodes = [...root.querySelectorAll(":scope > :is(.d95-window, dialog)")];
    this.icons = root.querySelector(":scope > .d95-icons");
    this.bar = root.querySelector(":scope > .d95-taskbar") || make("nav", { class: "d95-taskbar" }, make("div", { class: "d95-tray" }, make("span", { class: "d95-clock" })));
    this.bar.remove();
    this.area = make("div", { class: "d95-area", role: root === document.body && !root.querySelector("main") && "main" }, [...root.childNodes]);
    this.tasks = make("div", { class: "d95-tasks", role: "group", "aria-label": w("windows") });
    this.voice = make("div", { class: "d95-say", role: "status" });
    this.bar.insertBefore(this.tasks, this.bar.querySelector(":scope > .d95-tray"));
    this.bar.setAttribute("aria-label", this.bar.getAttribute("aria-label") || w("taskbar"));
    this.bar.hidden = root.dataset.taskbar === "off";
    taskbar(this.bar);
    root.append(this.area, this.bar, this.voice);
    root.dataset.ready = "";
    this.memory = root.hasAttribute("data-remember") ? `d95:${root.dataset.remember || root.id || "desktop"}` : null;
    this.measure();
    this.begin(nodes);
    root.addEventListener("click", (e) => this.link(e));
    root.addEventListener("keydown", (e) => { if (e.key === "F6" && plain(e) && this.switch(e.shiftKey ? -1 : 1)) e.preventDefault(); });
    this.area.addEventListener("pointerdown", (e) => { if (e.target === this.area) this.activate(null); });
    new ResizeObserver(() => { this.measure(); for (const v of this.wins) if (v.placed) { v.place(); v.overflow(); } }).observe(root);
    if (this.find(address())) this.open(address());
  }

  /** The first view: what the page says, or what this visitor left behind. */
  begin(nodes) {
    let old = {};
    try { old = JSON.parse(localStorage.getItem(this.memory)) || {}; } catch { /* no storage, or a damaged entry */ }
    for (const n of nodes) this.add(n);
    const usual = this.wins.filter((v) => !v.dialog), has = (v, a) => v.node.hasAttribute(a), open = usual.filter((v) => (old[v.id] ? old[v.id].state !== "closed" : !has(v, "data-closed")));
    for (const v of usual) v.node.hidden = true;
    for (const v of open.sort((a, b) => (old[a.id]?.z ?? 0) - (old[b.id]?.z ?? 0))) {
      const m = old[v.id];
      if (m?.box?.x !== undefined) { Object.assign(v.box, m.box); v.kept = true; }
      v.open({ calm: true });
      if (m ? m.max : has(v, "data-maximized")) v.maximize(true);
      if (m ? m.state === "minimized" : has(v, "data-minimized")) { v.node.hidden = true; v.state = "minimized"; }
    }
    this.top();
    this.loaded = true;
  }

  /** Pixels of the screen for one pixel of the desktop. */
  get scale() { return this.root.getBoundingClientRect().width / this.root.offsetWidth || 1; }

  measure() {
    this.phone = this.root.offsetWidth < 480;
    this.root.classList.toggle("is-phone", this.phone);
    this.cover();
  }

  /** On a phone, and when the active window is maximized, everything behind it is taken away from Tab and from the screen reader. */
  cover() {
    for (const v of this.wins) v.node.classList.toggle("is-max", !v.dialog && (v.max || this.phone));
    this.area.classList.toggle("is-covered", !!this.active && (this.phone || this.active.max));
  }

  add(node) { const v = new Win(this, node); this.wins.push(v); return v; }
  find(what) { return this.wins.find((v) => v.id === what || v.node === what); }

  /** open("id") shows a window of the page. open({ id, title, icon, body, x, y, w, h, fixed }) makes a new one, body is a text or an element. */
  open(what) {
    if (typeof what !== "object" || what instanceof Element) return this.find(what)?.open();
    const known = what.id && this.find(what.id);
    if (known) return known.open();
    const { id, title = "", icon, body = "", x, y, w, h, fixed } = what;
    const node = make("section", { id, "data-x": x, "data-y": y, "data-w": w, "data-h": h, "data-fixed": fixed }, make("h2", {}, icon && make("img", { src: icon, alt: "" }), title), body);
    node.hidden = true;
    this.area.append(node);
    return this.add(node).open();
  }

  /** The first place of a window: what the page asks for, or a cascade beside the shortcuts, but always the whole window on the desktop. */
  lay(v) {
    if (v.kept) { v.place(); return; } // where the visitor left it
    const n = this.wins.filter((o) => o.placed).length - 1, { offsetWidth: W, offsetHeight: H } = this.area, { x, y, w } = v.box, step = (n % 7) * 22;
    if (w === undefined && v.node.offsetWidth > W - 8) v.box.w = W - 8;
    v.place(); // first its size, then its place
    v.place({ x: within(x ?? (this.icons ? 92 : 12) + step, 0, W - v.node.offsetWidth), y: within(y ?? 12 + step, 0, H - v.node.offsetHeight) });
  }

  activate(v) {
    this.active = v;
    if (v) v.node.style.zIndex = v.z = ++this.z;
    for (const o of this.wins) { o.node.classList.toggle("is-active", o === v); o.task?.setAttribute("aria-pressed", String(o === v)); }
    if (v?.task) this.tasks.scrollLeft = v.task.offsetLeft - this.tasks.offsetLeft - this.tasks.clientWidth / 2; // with many windows the bar scrolls
    this.cover();
    v?.tell("focus");
  }

  top() { this.activate(this.wins.filter((v) => v.state === "open").sort((a, b) => b.z - a.z)[0] || null); return this.active; }

  /** After a window has gone: back to where the visitor came from, to the next window or to the desktop. */
  next(from) {
    const v = this.top(), seen = (n) => n?.isConnected && n !== document.body && !n.closest("[hidden]") && getComputedStyle(n).visibility === "visible";
    [from, v?.node, this.icons?.querySelector("a"), this.bar.querySelector("button, a")].find(seen)?.focus({ preventScroll: true });
  }

  /** F6 and Shift+F6 walk through all windows, the panel shows where you are. */
  switch(step) {
    const all = this.wins.filter((v) => v.state !== "closed" && !v.dialog);
    if (!all.length || this.root.querySelector("dialog[open]")) return false;
    const v = all[(all.indexOf(this.active) + step + all.length) % all.length], big = (o) => this.icons?.querySelector(`a[href="#${CSS.escape(o.id)}"] img`)?.src || o.icon;
    v.open();
    this.panel?.remove();
    this.panel = make("div", { class: "d95-switch", "aria-hidden": "true" }, make("div", {}, all.map((o) => make("i", { class: o === v && "on" }, big(o) && make("img", { src: big(o), alt: "" })))), make("p", {}, v.title));
    this.root.append(this.panel);
    clearTimeout(this.gone);
    this.gone = setTimeout(() => this.panel.remove(), 900);
    return true;
  }

  /** <a href="#id"> opens the window with this id. */
  link(e) {
    const a = e.target.closest("a[href^='#']"), v = a && !e.defaultPrevented && this.find(decodeURIComponent(a.getAttribute("href").slice(1)));
    if (!v) return;
    e.preventDefault();
    v.open({ from: a });
  }

  /** Restore, Move, Size, Minimize, Maximize, Close. */
  windowMenu(v) {
    if (!this.sys) {
      const act = { restore: (o) => o.maximize(false), move: (o) => o.steer("move"), size: (o) => o.steer("size"), minimize: (o) => o.minimize(), maximize: (o) => o.maximize(true), close: (o) => o.close() };
      this.sys = make("ul", { "aria-label": word(this.root, "menu") }, Object.entries(act).map(([k, f]) => [k === "close" && make("li", {}, make("hr")), make("li", {}, make("button", { type: "button", "data-do": k, onclick: () => f(this.of) }, word(this.root, k)))]).flat().filter(Boolean));
      this.root.append(this.sys);
      this.showSys = popup(this.sys, () => this.of?.sys);
    }
    this.of = v;
    const no = { restore: !v.max, move: v.max || this.phone, size: v.max || v.fixed || this.phone, maximize: v.max || v.fixed || this.phone };
    for (const b of this.sys.querySelectorAll("button")) b.setAttribute("aria-disabled", String(!!no[b.dataset.do]));
    const a = v.head.getBoundingClientRect(), r = this.root.getBoundingClientRect(), k = this.scale;
    this.showSys();
    this.sys.style.left = within((a.left - r.left) / k, 0, this.root.offsetWidth - this.sys.offsetWidth) + "px";
    this.sys.style.top = within((a.bottom - r.top) / k, 0, this.root.offsetHeight - this.sys.offsetHeight) + "px";
  }

  /** The title bar flies from the shortcut to the window, not when the visitor asked for less motion. */
  fly(from, to) {
    if (calm() || !this.loaded || !from?.isConnected || from === document.body || !to) return;
    const k = this.scale, r = this.root.getBoundingClientRect(), pose = (n) => { const b = n.getBoundingClientRect(); return b.width && { transform: `translate(${(b.left - r.left) / k}px, ${(b.top - r.top) / k}px) scaleX(${b.width / k / 100})` }; }, a = pose(from), b = pose(to);
    if (!a || !b) return;
    const bar = make("div", { class: "d95-fly" });
    this.root.append(bar);
    bar.animate([a, b], { duration: 180, easing: "steps(9)" }).onfinish = () => bar.remove();
  }

  say(text) { this.voice.textContent = ""; clearTimeout(this.said); this.said = setTimeout(() => { this.voice.textContent = text; }, 60); }

  /** Only with data-remember: place, size and state of the windows stay in localStorage of this browser. */
  save() {
    if (!this.memory || !this.loaded) return;
    const all = Object.fromEntries(this.wins.filter((v) => !v.dialog).map((v) => [v.id, { box: v.placed ? v.box : {}, state: v.state, max: v.max, z: v.z }]));
    try { localStorage.setItem(this.memory, JSON.stringify(all)); } catch { /* private mode, or full */ }
  }
}
const address = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch { return ""; } }; // a damaged address opens the page

/* ---------- section of a page ---------- */
class Part extends Frame {
  constructor(home, node) {
    const names = (node.dataset.buttons ?? "minimize maximize").split(" "), act = { minimize: () => this.minimize(), maximize: () => this.maximize() };
    super(home, node, Object.fromEntries(Object.entries(act).filter(([k]) => names.includes(k))));
    this.min = false;
    this.head.addEventListener("dblclick", (e) => { if (!e.target.closest("button") && this.buttons.maximize) this.maximize(); });
    node.addEventListener("beforematch", () => this.minimize(false)); // the search of the browser found something in a section that is rolled up
    if (node.hasAttribute("data-minimized")) this.minimize(true);
  }

  open() { this.home.go(this); return this; }

  /** Only the title bar stays. */
  minimize(on = !this.min) {
    if (on === this.min) return;
    if (on) this.maximize(false);
    this.min = on;
    this.node.classList.toggle("is-min", on);
    for (const n of this.node.children) if (n !== this.head) { if (on) n.setAttribute("hidden", "until-found"); else n.removeAttribute("hidden"); }
    if (this.buttons.minimize) change(this.buttons.minimize, on ? "restore" : "minimize");
    this.tell(on ? "minimize" : "restore");
  }

  /** The window fills the screen above the taskbar. The rest of the page cannot be reached until then, Escape brings it back. */
  maximize(on = !this.max) {
    if (on === this.max) return;
    if (on) { this.minimize(false); this.home.wins.find((v) => v.max)?.maximize(false); }
    this.max = on;
    this.node.classList.toggle("is-max", on);
    for (let n = this.node; n !== this.home.root; n = n.parentElement) for (const o of n.parentElement.children) if (o !== n && !o.matches(".d95-taskbar, .d95-say, script, dialog")) o.inert = on;
    if (this.buttons.maximize) change(this.buttons.maximize, on ? "restore" : "maximize");
    this.overflow();
    this.home.activate(this);
    if (!on) this.node.scrollIntoView({ block: "nearest", behavior: "instant" });
    this.tell(on ? "maximize" : "restore");
  }
}

/* ---------- page ---------- */
class Page {
  constructor(root) {
    Object.assign(this, { root, active: null, near: new Set() });
    if (!root.closest(".d95")) root.classList.add("d95");
    this.wins = [...root.querySelectorAll(".d95-window:not(dialog)")].map((n) => new Part(this, n));
    for (const n of root.querySelectorAll("dialog.d95-window")) new Win(alone(root), n);
    this.voice = make("div", { class: "d95-say", role: "status" });
    this.nav();
    root.append(this.voice);
    this.links = [...this.bar.querySelectorAll(".d95-tasks > a")];
    // The active window is the one that crosses a line in the upper third of the screen, at the top of the page the first one and at its very end the last one, however short they are.
    let end = false;
    const choose = () => {
      const near = (v) => this.near.has(v?.node), v = end && scrollY > 0 ? this.wins.at(-1) : near(this.active) ? this.active : scrollY < 4 ? this.wins[0] : this.wins.find(near);
      if (v && !this.held) this.activate(v);
    };
    const seen = new IntersectionObserver((all) => { for (const e of all) this.near[e.isIntersecting ? "add" : "delete"](e.target); choose(); }, { rootMargin: "-33% 0px -66% 0px" });
    for (const v of this.wins) seen.observe(v.node);
    const last = make("div", { style: "height: 1px", "aria-hidden": "true" });
    root.append(last);
    new IntersectionObserver((all) => { end = all.at(-1).isIntersecting; choose(); }).observe(last); // which of the two reports first is not certain, so both ask the same question
    for (const t of ["pointerdown", "focusin"]) root.addEventListener(t, (e) => { const v = this.wins.find((o) => o.node.contains(e.target)); if (v && v !== this.active) this.activate(v); });
    root.addEventListener("click", (e) => {
      const a = e.target.closest("a[href^='#']"), id = a && decodeURIComponent(a.getAttribute("href").slice(1)), box = id && document.getElementById(id), v = this.holder(id);
      if (box?.tagName === "DIALOG") { e.preventDefault(); box.showModal(); } else if (v) this.reveal(v);
    });
    root.addEventListener("keydown", (e) => { const v = this.wins.find((o) => o.max); if (e.key === "Escape" && v && !e.defaultPrevented && !root.querySelector("dialog[open]")) { v.maximize(false); v.buttons.maximize?.focus(); } });
    root.dataset.ready = "";
    const first = this.holder(address());
    if (first) this.reveal(first); else this.activate(this.wins[0]);
  }

  /** What is not in the HTML is made here: the taskbar, a button for every section, the start menu. */
  nav() {
    const { root } = this;
    this.bar = root.querySelector(":scope > .d95-taskbar") || root.appendChild(make("nav", { class: "d95-taskbar", "aria-label": word(root, "sections") }));
    let tasks = this.bar.querySelector(":scope > .d95-tasks");
    if (!tasks) {
      tasks = make("div", { class: "d95-tasks" }, this.wins.map((v) => make("a", { href: `#${v.node.id}` }, v.icon && make("img", { src: v.icon, alt: "" }), v.title)));
      this.bar.insertBefore(tasks, this.bar.querySelector(":scope > .d95-tray"));
    }
    [...tasks.children].forEach(wrap);
    if (!this.bar.querySelector(":scope > .d95-start")) this.bar.prepend(make("ul", { class: "d95-start", "data-side": document.title.split(/[,:|-]/)[0].trim() }, [...tasks.children].map((a) => make("li", {}, make("a", { href: a.getAttribute("href") }, a.querySelector("img")?.cloneNode(), a.textContent.trim())))));
    taskbar(this.bar);
  }

  /** While the browser jumps, and while a window fills the screen, scrolling does not change the active window. */
  get held() { return this.pinned || this.wins.some((v) => v.max); }

  find(what) { return this.wins.find((v) => v.id === what || v.node === what); }
  holder(id) { const n = id && document.getElementById(id); return n && this.wins.find((v) => v.node.contains(n)); }

  activate(v) {
    if (v === this.active) return;
    this.active = v;
    for (const o of this.wins) o.node.classList.toggle("is-active", o === v);
    const now = v && this.links.find((a) => this.holder(a.getAttribute("href").slice(1)) === v);
    if (!now) return; // a window without a button of its own leaves the last one pressed
    for (const a of this.links) if (a === now) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
  }

  /** Before the browser jumps to a section: it is unrolled, and nothing covers it. Until the jump is over the line in the upper third is not asked. */
  reveal(v) {
    const top = this.wins.find((o) => o.max);
    if (top && top !== v) top.maximize(false);
    v.minimize(false);
    this.activate(v);
    this.pinned = true;
    clearTimeout(this.pin);
    const free = () => { clearTimeout(this.pin); this.pin = setTimeout(() => { this.pinned = false; }, 120); };
    addEventListener("scrollend", free, { once: true });
    this.pin = setTimeout(free, 1200);
  }

  go(v) { this.reveal(v); v.node.scrollIntoView(); v.node.focus({ preventScroll: true }); }
  open(id) { return this.find(id)?.open(); }
}

/* ---------- questions ---------- */
/** dialog({ title, text, icon: "info" | "question" | "warning" | "error", buttons: ["Yes", "No"] }) gives the text of the button, or null after Escape. */
const disc = (fill, inner) => `<path d="M10 1h12v1h3v1h2v2h2v2h1v3h1v12h-1v3h-1v2h-2v2h-2v1h-3v1H10v-1H7v-1H5v-2H3v-2H2v-3H1V10h1V7h1V5h2V3h2V2h3z"/><path fill="${fill}" d="M10 2h12v1h3v1h1v2h2v1h1v3h1v12h-1v3h-1v1h-2v2h-1v1h-3v1H10v-1H7v-1H6v-2H4v-1H3v-3H2V10h1V7h1V6h2V4h1V3h3z"/>${inner}`;
const FACES = {
  info: disc("#fff", '<path fill="#000080" d="M14 7h4v4h-4zM12 13h6v9h2v3h-8v-3h2v-6h-2z"/>'),
  question: disc("#fff", '<path fill="#000080" d="M12 6h8v2h2v6h-2v2h-2v4h-4v-5h2v-2h2v-3h-4v3h-4V8h2zM14 22h4v4h-4z"/>'),
  error: disc("#c01010", '<path fill="#fff" d="M9 9h4v2h2v2h2v-2h2V9h4v4h-2v2h-2v2h2v2h2v4h-4v-2h-2v-2h-2v2h-2v2H9v-4h2v-2h2v-2h-2v-2H9z"/>'),
  warning: '<path d="M15 1h2v1h1v2h1v2h1v2h1v2h1v2h1v2h1v2h1v2h1v2h1v2h1v2h1v2h1v4H2v-4h1v-2h1v-2h1v-2h1v-2h1v-2h1v-2h1v-2h1v-2h1V8h1V6h1V4h1V2h1z"/><path fill="#ffd21e" d="M15 3h2v2h1v2h1v2h1v2h1v2h1v2h1v2h1v2h1v2h1v2h1v2h1v3H4v-3h1v-2h1v-2h1v-2h1v-2h1v-2h1v-2h1v-2h1V9h1V7h1V5h1z"/><path d="M14 10h4v10h-4zM14 22h4v3h-4z"/>',
};
function dialog({ title = document.title, text = "", icon = "info", buttons } = {}) {
  const desk = desks[0], home = desk?.root || document.querySelector(".d95-page") || document.querySelector(".d95") || document.body, words = make("p", {}, text), names = buttons || [word(home, "ok")], back = document.activeElement;
  return new Promise((done) => {
    const node = make("dialog", { role: icon === "warning" || icon === "error" ? "alertdialog" : null, "aria-describedby": idOf(words, "text") }, make("h2", {}, title),
      make("div", { class: "d95-ask" }, svg(32, 32, FACES[icon] || FACES.info), words), make("div", { class: "d95-row" }, names.map((n, i) => make("button", { type: "button", class: i ? null : "d95-default", autofocus: !i, onclick: () => node.close(n) }, n))));
    home.append(node);
    new Win(desk || alone(home), node);
    node.addEventListener("close", () => { node.remove(); if (back?.isConnected) back.focus({ preventScroll: true }); done(names.includes(node.returnValue) ? node.returnValue : null); });
    node.showModal();
  });
}
/** What a dialog needs of a desktop when there is none. */
const alone = (root) => ({ root, save() {}, get scale() { return root.getBoundingClientRect().width / root.offsetWidth || 1; } });

/* ---------- films and photos ---------- */
/** <figure class="d95-player"><video controls ...></video></figure>. The bar with buttons takes the place of the controls of the browser. */
function player(box) {
  const v = box.querySelector("video"), time = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`, w = (k) => word(box, k);
  if (!v) return;
  const run = button(box, "play", () => { stopped = !v.paused; if (v.paused) v.play().catch(() => {}); else v.pause(); });
  const track = make("input", { type: "range", min: 0, max: 1000, step: 1, value: 0, "aria-label": w("position") }), clock = make("output", { "aria-hidden": "true" }, "0:00");
  let stopped = false; // by the visitor: then it does not begin again by itself
  const show = () => { const d = v.duration || 0; if (!held) track.value = d ? (v.currentTime / d) * 1000 : 0; clock.textContent = d ? `${time(v.currentTime)} / ${time(d)}` : time(0); track.setAttribute("aria-valuetext", `${time(v.currentTime)} ${w("of")} ${time(d)}`); };
  let held = false;
  track.addEventListener("input", () => { held = true; if (v.duration) v.currentTime = (track.value / 1000) * v.duration; });
  track.addEventListener("change", () => { held = false; });
  for (const t of ["timeupdate", "loadedmetadata", "seeked", "emptied"]) v.addEventListener(t, show);
  for (const t of ["play", "pause"]) v.addEventListener(t, () => change(run, v.paused ? "play" : "pause"));
  v.addEventListener("click", () => { if (!v.controls) run.click(); });
  const loud = v.hasAttribute("data-silent") ? null : button(box, "sound", () => { v.muted = !v.muted; }, { "aria-pressed": String(!v.muted) });
  if (loud) v.addEventListener("volumechange", () => { loud.setAttribute("aria-pressed", String(!v.muted)); loud.replaceChildren(sign(v.muted ? "mute" : "sound")); });
  if (loud && v.muted) loud.replaceChildren(sign("mute"));
  const large = v.requestFullscreen || v.webkitEnterFullscreen, full = large && button(box, "full", () => { v.controls = true; large.call(v); }); // the second one is for the iPhone
  document.addEventListener("fullscreenchange", () => { v.controls = document.fullscreenElement === v; });
  v.addEventListener("webkitendfullscreen", () => { v.controls = false; });
  v.controls = false;
  v.after(make("div", { class: "d95-play", role: "group", "aria-label": v.getAttribute("aria-label") }, run, button(box, "stop", () => { v.currentTime = 0; }), track, clock, loud, full));
  show();
  if (!v.hasAttribute("data-autoplay")) return;
  v.muted = true; // data-autoplay: plays only while it is on the screen, and does not begin by itself when the visitor asked for less motion
  new IntersectionObserver(([e]) => { if (!e.isIntersecting) v.pause(); else if (!stopped && !calm()) v.play().catch(() => {}); }, { threshold: 0.35 }).observe(v);
}

/** <ul class="d95-photos"><li><a href="large.jpg"><img src="small.jpg" alt="..."></a></li></ul>. A click shows the large one in a window. */
function photos(ul) {
  const all = [...ul.querySelectorAll("a:has(img)")], text = (a) => a.dataset.text || a.querySelector("img").alt;
  const show = (from) => {
    let i = all.indexOf(from);
    const home = ul.closest(".d95-desktop, .d95-page") || ul.closest(".d95"), pic = make("img", {}), line = make("span", {}), at = make("span", { role: "status" });
    const go = (step) => {
      i = (i + step + all.length) % all.length;
      pic.src = all[i].href;
      pic.alt = all[i].querySelector("img").alt;
      line.textContent = text(all[i]);
      at.textContent = `${i + 1} ${word(ul, "of")} ${all.length}`;
    };
    const step = (name, n) => { const b = button(ul, name, () => go(n)); b.dataset.tip = word(ul, name); return b; };
    const node = make("dialog", { class: "d95-viewer" }, make("h2", {}, ul.dataset.label || document.title), all.length > 1 && make("div", { class: "d95-toolbar" }, step("previous", -1), step("next", 1)), pic, make("p", { class: "d95-status" }, line, at));
    home.append(node);
    new Win(desks.find((d) => d.root === home) || alone(home), node);
    node.addEventListener("keydown", (e) => { const n = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (n && plain(e)) { e.preventDefault(); go(n); } });
    node.addEventListener("close", () => { node.remove(); all[i].focus(); });
    go(0);
    node.showModal();
  };
  ul.addEventListener("click", (e) => { const a = e.target.closest("a"); if (all.includes(a) && plain(e) && !e.shiftKey) { e.preventDefault(); show(a); } });
}

/* ---------- start ---------- */
/** Gives roles and keys to the widgets inside a node. Call it for parts of the page that you add later. */
function upgrade(root) {
  const each = (css, fn) => { for (const n of [...(root.matches?.(css) ? [root] : []), ...root.querySelectorAll(css)]) if (!done.has(n)) { done.add(n); fn(n); } };
  each(".d95-tabs", tabs);
  each(".d95-list", list);
  each(".d95-icons", shortcuts);
  each(".d95-player", player);
  each(".d95-photos", photos);
  each(".d95-menubar", (ul) => { const m = new Menu(ul); document.addEventListener("pointerdown", (e) => { if (!ul.contains(e.target)) m.closeIn(ul); }); });
  return root;
}
const done = new WeakSet(), desks = [], pages = [];

/** scheme("night"), scheme("") follows the system again. The choice is not stored. */
function scheme(name) {
  const n = (desks[0] || pages[0])?.root.closest(".d95") || document.querySelector(".d95");
  if (name) n.dataset.scheme = name; else delete n.dataset.scheme;
}

function start() {
  for (const n of document.querySelectorAll(".d95-desktop:not([data-ready])")) desks.push(new Desk(n));
  for (const n of document.querySelectorAll(".d95-page:not([data-ready])")) pages.push(new Page(n));
  for (const n of document.querySelectorAll(".d95")) upgrade(n);
  document.dispatchEvent(new CustomEvent("d95:ready"));
}
globalThis.Desktop95 = { desks, pages, dialog, scheme, upgrade, words: WORDS, open: (what) => (desks[0] || pages[0])?.open(what) };

let begun = false;
const begin = () => { if (!begun) { begun = true; start(); } };
if (document.readyState === "complete") begin(); else { document.addEventListener("DOMContentLoaded", begin); addEventListener("load", begin); }
})();
