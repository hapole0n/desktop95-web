/* desktop95-web 0.1.0, MIT licence, https://github.com/hapole0n/desktop95-web
   Windows, taskbar, menus, tabs, lists and dialogs for desktop95.css. No dependency.
   A classic script on purpose: <script defer src="desktop95.js"> also works when the page is opened with a double click.
   For import use desktop95.mjs. Everything public is in the global object Desktop95. */
(() => {
"use strict";
const WORDS = {
  en: { taskbar: "Taskbar", start: "Start", menu: "Window menu", restore: "Restore", move: "Move", size: "Size", minimise: "Minimise", maximise: "Maximise", close: "Close", opened: "opened", closed: "closed", minimised: "minimised",
    keys: "Arrow keys move, with Shift in small steps. Enter keeps, Escape takes it back.", ok: "OK", open: "Open windows" },
  pl: { taskbar: "Pasek zadań", start: "Start", menu: "Menu okna", restore: "Przywróć", move: "Przenieś", size: "Zmień rozmiar", minimise: "Minimalizuj", maximise: "Maksymalizuj", close: "Zamknij", opened: "otwarte", closed: "zamknięte", minimised: "zminimalizowane",
    keys: "Strzałki przesuwają, z klawiszem Shift o mały krok. Enter zatwierdza, Escape cofa.", ok: "OK", open: "Otwarte okna" },
};
const word = (node, key) => (WORDS[(node.closest("[lang]")?.lang || "en").slice(0, 2)] || WORDS.en)[key] ?? WORDS.en[key];

/* ---------- small helpers ---------- */
const make = (tag, props = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith("on")) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? "" : v);
  }
  n.append(...kids.flat().filter((x) => x !== undefined && x !== null));
  return n;
};
let count = 0;
const idOf = (node, word = "d95") => (node.id ||= `${word}-${++count}`);
const within = (v, lo, hi) => Math.max(lo, Math.min(v, Math.max(lo, hi)));
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const svg = (w, h, inner) => { const t = document.createElement("template"); t.innerHTML = `<svg viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" aria-hidden="true" focusable="false">${inner}</svg>`; return t.content.firstChild; };
const picture = (src) => src && make("img", { src, alt: "", draggable: "false" });
const SIGNS = {
  window: "M1 1h14v12H1zM2 4v8h12V4z",
  minimise: "M4 9h6v2H4z", maximise: "M3 2h9v9H3zM4 4v6h7V4z", restore: "M5 2h6v6H9v3H3V5h2zM6 4v1h3v2h1V4zM4 7v3h4V7z",
  close: "M4 3h2v1h1v1h1V4h1V3h2v1h-1v1H9v1H8v1h1v1h1v1h1v1H9V9H8V8H7v1H6v1H4V9h1V8h1V7h1V6H6V5H5V4H4z",
};
const sign = (name) => svg(16, 14, `<path fill="currentColor" fill-rule="evenodd" d="${SIGNS[name]}"/>`);
const disc = (fill, inner) => `<circle cx="16" cy="16" r="14.5" fill="#000"/><circle cx="16" cy="16" r="13.5" fill="${fill}"/>${inner}`;
const ASK = {
  info: disc("#fff", '<path fill="#000080" d="M14 7h4v4h-4zM12 13h6v9h2v3h-8v-3h2v-6h-2z"/>'),
  question: disc("#fff", '<path fill="#000080" d="M12 7h8v2h2v6h-2v2h-2v3h-4v-5h2v-2h2v-3h-4v3h-4V9h2zM14 22h4v4h-4z"/>'),
  error: disc("#c01010", '<path fill="#fff" d="M9 9h4v2h2v2h2v-2h2V9h4v4h-2v2h-2v2h2v2h2v4h-4v-2h-2v-2h-2v2h-2v2H9v-4h2v-2h2v-2h-2v-2H9z"/>'),
  warning: '<path d="M15 1h2l14 27v2H1v-2z"/><path fill="#ffd21e" d="M15.500 4h1L29 28H3z"/><path d="M14 11h4v10h-4zM14 23h4v3h-4z"/>',
};

/** The next item of a list whose text begins with this letter. */
const letter = (items, from, key) => {
  if (key.length !== 1 || key === " ") return undefined;
  const order = [...items.slice(from + 1), ...items.slice(0, from + 1)];
  return order.find((n) => n.textContent.trim().toLowerCase().startsWith(key.toLowerCase()));
};

/* ---------- menus: one piece of code for the menu bar, the start menu and the window menu ---------- */
const itemsOf = (ul) => [...ul.children].map((li) => li.firstElementChild).filter((n) => n?.matches("button, a") && !n.hidden);
const subOf = (item) => (item.nextElementSibling?.tagName === "UL" ? item.nextElementSibling : null);
class Menu {
  /** popup: function that hides the whole menu. Without it the first level is a bar that stays. */
  constructor(ul, popup) {
    Object.assign(this, { ul, popup, bar: !popup });
    this.roles(ul, this.bar ? "menubar" : "menu");
    if (this.bar) itemsOf(ul)[0]?.setAttribute("tabindex", "0");
    ul.addEventListener("keydown", (e) => this.key(e));
    ul.addEventListener("click", (e) => this.click(e), true);
    ul.addEventListener("pointerover", (e) => { if (e.pointerType === "mouse") this.hover(e.target.closest("[role^=menuitem]")); });
    ul.addEventListener("focusout", (e) => { if (!ul.contains(e.relatedTarget)) this.shut(false); });
  }

  roles(ul, role) {
    ul.setAttribute("role", role);
    for (const li of ul.children) {
      li.setAttribute("role", "none");
      const item = li.firstElementChild;
      if (!item?.matches("button, a")) continue;
      item.setAttribute("role", item.hasAttribute("aria-checked") ? (item.dataset.group ? "menuitemradio" : "menuitemcheckbox") : "menuitem");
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
    const li = item.parentElement, sub = subOf(item);
    this.closeIn(li.parentElement);
    li.classList.add("is-open");
    item.setAttribute("aria-expanded", "true");
    li.classList.remove("to-left", "to-top");
    const box = sub.getBoundingClientRect(), room = (li.closest(".d95-desktop") || document.documentElement).getBoundingClientRect();
    li.classList.toggle("to-left", box.right > room.right && this.level(item) === "menu");
    li.classList.toggle("to-top", box.bottom > room.bottom && this.level(item) === "menu");
    if (first) itemsOf(sub)[0]?.focus();
  }

  closeIn(ul) {
    for (const li of ul.querySelectorAll(".is-open")) { li.classList.remove("is-open"); li.firstElementChild.setAttribute("aria-expanded", "false"); }
  }

  /** back: the focus returns to where it was. */
  shut(back = true) { this.closeIn(this.ul); this.popup?.(back); }
  level(item) { return item.closest("ul").getAttribute("role"); }

  hover(item) {
    if (!item || item === document.activeElement || (this.bar && this.level(item) === "menubar" && !this.ul.querySelector(".is-open"))) return;
    item.focus({ preventScroll: true });
    if (subOf(item)) this.open(item); else this.closeIn(item.closest("ul"));
  }

  click(e) {
    const item = e.target.closest("[role^=menuitem]");
    if (!item) return;
    if (item.getAttribute("aria-disabled") === "true") { e.preventDefault(); e.stopPropagation(); return; }
    if (subOf(item)) { if (item.parentElement.classList.contains("is-open") && e.detail) this.closeIn(item.closest("ul")); else this.open(item, !e.detail); return; }
    if (item.getAttribute("role") === "menuitemcheckbox") item.setAttribute("aria-checked", String(item.getAttribute("aria-checked") !== "true"));
    if (item.dataset.group) for (const n of this.ul.querySelectorAll("[data-group]")) if (n.dataset.group === item.dataset.group) n.setAttribute("aria-checked", String(n === item));
    if (this.bar) document.activeElement?.blur?.();
    this.shut(); // first the menu goes away and the focus returns, then the listener of the page runs
  }

  key(e) {
    const item = e.target.closest("[role^=menuitem]");
    if (!item || e.ctrlKey || e.metaKey || e.altKey) return;
    const ul = item.closest("ul"), flat = ul.getAttribute("role") === "menubar", list = itemsOf(ul), i = list.indexOf(item), above = ul.parentElement.firstElementChild, first = ul === this.ul;
    const go = (n) => { if (!n) return; if (flat) list.forEach((x) => { x.tabIndex = x === n ? 0 : -1; }); const was = flat && ul.querySelector(".is-open"); n.focus(); if (was && subOf(n)) this.open(n); };
    const beside = (step) => { const bar = itemsOf(this.ul), at = bar.findIndex((n) => n.parentElement.contains(item)), n = bar[(at + step + bar.length) % bar.length]; bar.forEach((x) => { x.tabIndex = x === n ? 0 : -1; }); n.focus(); if (subOf(n)) this.open(n, true); };
    const next = list[(i + 1) % list.length], before = list[(i - 1 + list.length) % list.length];
    const act = {
      ArrowDown: () => (flat ? subOf(item) && this.open(item, true) : go(next)), ArrowUp: () => (flat ? 0 : go(before)),
      ArrowRight: () => (flat ? go(next) : subOf(item) ? this.open(item, true) : this.bar && beside(1)),
      ArrowLeft: () => (flat ? go(before) : first ? 0 : above.closest("ul").getAttribute("role") === "menubar" ? beside(-1) : (this.closeIn(above.closest("ul")), above.focus())),
      Home: () => go(list[0]), End: () => go(list.at(-1)),
      Escape: () => { if (first) this.shut(); else { this.closeIn(above.closest("ul")); above.focus(); } },
      " ": () => item.click(),
    }[e.key];
    if (act) act();
    else { const n = letter(list, i, e.key); if (!n) return; go(n); }
    e.preventDefault();
    e.stopPropagation();
  }
}

/* ---------- tabs and lists ---------- */
function tabs(box) {
  const panels = [...box.children].filter((n) => n.dataset.tab !== undefined), bar = make("div", { role: "tablist", "aria-label": box.dataset.label || box.getAttribute("aria-label") });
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
    if (to === undefined) return;
    e.preventDefault();
    show((to + n) % n, true);
  });
  box.prepend(bar);
  show(Math.max(0, panels.findIndex((p) => p.hasAttribute("data-selected"))));
}

function list(ul) {
  const items = () => [...ul.children];
  ul.setAttribute("role", "listbox");
  ul.tabIndex = 0;
  if (ul.dataset.label) ul.setAttribute("aria-label", ul.dataset.label);
  const choose = (li, tell = true) => {
    if (!li) return;
    for (const n of items()) { n.setAttribute("role", "option"); n.setAttribute("aria-selected", String(n === li)); n.classList.toggle("is-current", n === li); }
    ul.setAttribute("aria-activedescendant", idOf(li, "option"));
    ul.dataset.value = li.dataset.value ?? li.textContent.trim();
    if (!tell) return;
    const a = li.getBoundingClientRect(), b = ul.getBoundingClientRect(), k = b.height / ul.offsetHeight || 1;
    if (a.top < b.top) ul.scrollTop -= (b.top - a.top) / k + 2; else if (a.bottom > b.bottom) ul.scrollTop += (a.bottom - b.bottom) / k + 2;
    ul.dispatchEvent(new Event("change", { bubbles: true }));
  };
  for (const n of items()) { n.setAttribute("role", "option"); n.setAttribute("aria-selected", "false"); }
  const marked = items().find((n) => n.hasAttribute("data-selected"));
  if (marked) choose(marked, false);
  const now = () => items().findIndex((n) => n.classList.contains("is-current"));
  const pick = () => ul.dispatchEvent(new CustomEvent("d95:pick", { bubbles: true, detail: ul.dataset.value }));
  ul.addEventListener("click", (e) => { const li = e.target.closest("li"); if (li && li.parentElement === ul) choose(li); });
  ul.addEventListener("dblclick", pick);
  ul.addEventListener("keydown", (e) => {
    const all = items(), i = now(), page = Math.max(1, Math.floor(ul.clientHeight / (all[0]?.offsetHeight || 18)) - 1);
    if (e.key === "Enter" && i >= 0) { pick(); return; }
    const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: all.length - 1, PageDown: i + page, PageUp: i - page }[e.key];
    const li = to === undefined ? letter(all, i, e.key) : all[within(to, 0, all.length - 1)];
    if (!li || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    choose(li);
  });
}

/** Gives roles and keys to the widgets inside a node. Call it for parts of the page that you add later. */
function upgrade(root) {
  const each = (css, fn) => { for (const n of [...(root.matches?.(css) ? [root] : []), ...root.querySelectorAll(css)]) if (!n.d95) { n.d95 = true; fn(n); } };
  each(".d95-tabs", tabs);
  each(".d95-list", list);
  each(".d95-menubar", (ul) => { const m = new Menu(ul); document.addEventListener("pointerdown", (e) => { if (!ul.contains(e.target)) m.shut(); }); });
  return root;
}

/* ---------- tooltips: data-tip="text", with the mouse and with the keyboard ---------- */
let tip, tipOf, tipTimer;
function hideTip() { clearTimeout(tipTimer); tip?.remove(); tipOf?.removeAttribute("aria-describedby"); tip = tipOf = undefined; }
function showTip(node) {
  if (tipOf === node) return;
  hideTip();
  const home = node.closest("dialog") || node.closest(".d95-desktop") || node.closest(".d95");
  if (!home) return;
  tipOf = node;
  tip = make("div", { class: "d95-tip", role: "tooltip" }, node.dataset.tip);
  home.append(tip);
  node.setAttribute("aria-describedby", idOf(tip, "tip"));
  const a = node.getBoundingClientRect(), r = home.getBoundingClientRect(), k = r.width / home.offsetWidth || 1, y = (a.bottom - r.top) / k + home.scrollTop + 1;
  tip.style.left = within((a.left - r.left) / k + 6, 0, home.clientWidth - tip.offsetWidth - 2) + "px";
  tip.style.top = (y + tip.offsetHeight > home.clientHeight ? (a.top - r.top) / k + home.scrollTop - tip.offsetHeight - 1 : y) + "px";
}
document.addEventListener("pointerover", (e) => {
  const n = e.target.closest?.("[data-tip]");
  if (tip?.contains(e.target)) { clearTimeout(tipTimer); return; }
  clearTimeout(tipTimer);
  if (n && e.pointerType === "mouse") tipTimer = setTimeout(showTip, 500, n); else if (tip) tipTimer = setTimeout(hideTip, 150);
});
document.addEventListener("focusin", (e) => { if (e.target.matches("[data-tip]:focus-visible")) showTip(e.target); else hideTip(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") hideTip(); });
document.addEventListener("pointerdown", hideTip);

/* ---------- windows ---------- */
class Win {
  constructor(desk, node) {
    Object.assign(this, { desk, node, id: idOf(node, "window"), state: "closed", max: false, fixed: node.hasAttribute("data-fixed") });
    const d = node.dataset, h2 = node.querySelector(":scope > h2") || make("h2", {}, d.title || this.id), w = (k) => word(desk.root, k), dialog = node.tagName === "DIALOG";
    this.heading = h2;
    this.icon = d.icon;
    this.box = { x: +d.x, y: +d.y, w: +d.w || undefined, h: +d.h || undefined };
    for (const k of ["x", "y"]) if (d[k] === undefined) this.box[k] = undefined;
    const button = (name, fn) => make("button", { type: "button", "aria-label": w(name), "data-do": name, onclick: fn }, sign(name));
    this.head = make("header", { class: "d95-title" });
    if (!dialog) {
      this.sys = make("button", { type: "button", class: "d95-sys", "aria-label": w("menu"), "aria-haspopup": "menu", "aria-expanded": "false", onclick: () => desk.windowMenu(this) }, picture(this.icon) || sign("window"));
      this.head.append(this.sys);
    }
    this.head.append(h2);
    if (!dialog) this.head.append(button("minimise", () => this.minimise()));
    if (!dialog && !this.fixed) this.head.append(this.big = button("maximise", () => this.maximise()));
    this.head.append(button("close", () => this.close()));
    const own = [...node.childNodes].filter((n) => n !== h2), bars = own.filter((n) => n.matches?.(".d95-menubar")), status = own.filter((n) => n.matches?.(".d95-status"));
    this.body = make("div", { class: "d95-body" }, own.filter((n) => !bars.includes(n) && !status.includes(n)));
    node.replaceChildren(this.head, ...bars, this.body, ...status, ...["e", "s", "se"].map((way) => make("span", { class: "d95-grip", "data-way": way })));
    node.classList.add("d95-window");
    node.setAttribute("aria-labelledby", idOf(h2, "title"));
    if (!dialog) { node.setAttribute("role", "region"); node.tabIndex = -1; }
    upgrade(node);
    this.head.addEventListener("dblclick", (e) => { if (!e.target.closest("button") && !dialog && !this.fixed) this.maximise(); });
    if (dialog) return void this.dragDialog();
    this.drag(this.head, (s, dx, dy) => this.place({ x: s.x + dx, y: s.y + dy }));
    for (const g of node.querySelectorAll(":scope > .d95-grip")) this.drag(g, (s, dx, dy) => this.place({ ...(g.dataset.way.includes("e") && { w: s.w + dx }), ...(g.dataset.way.includes("s") && { h: s.h + dy }) }));
    node.addEventListener("pointerdown", () => { if (desk.active !== this) desk.activate(this); }, true);
    node.addEventListener("focusin", () => { if (desk.active !== this) desk.activate(this); });
  }

  get title() { return this.heading.textContent; }
  set title(text) { this.heading.textContent = text; if (this.task) this.task.lastChild.textContent = text; }

  size() { const n = this.node; return { x: this.box.x ?? n.offsetLeft, y: this.box.y ?? n.offsetTop, w: n.offsetWidth, h: n.offsetHeight }; }

  /** Moves or resizes. The title always stays inside the desktop. */
  place(change = {}) {
    const { area } = this.desk, W = area.offsetWidth, H = area.offsetHeight, b = Object.assign(this.box, change);
    if (b.w !== undefined) b.w = Math.round(within(b.w, 160, W));
    if (b.h !== undefined) b.h = Math.round(within(b.h, 60, H));
    const w = b.w ?? this.node.offsetWidth;
    b.x = Math.round(within(b.x ?? 0, 60 - w, W - 60));
    b.y = Math.round(within(b.y ?? 0, 0, H - 22));
    Object.assign(this.node.style, { left: b.x + "px", top: b.y + "px", width: b.w === undefined ? "" : b.w + "px", height: b.h === undefined ? "" : b.h + "px" });
  }

  drag(handle, step) {
    handle.addEventListener("pointerdown", (e) => {
      if (e.button || e.target.closest("button") || this.max || this.desk.phone) return;
      const k = this.desk.scale, s = this.size(), go = (v) => step(s, (v.clientX - e.clientX) / k, (v.clientY - e.clientY) / k);
      const stop = () => { handle.removeEventListener("pointermove", go); for (const t of ["pointerup", "pointercancel"]) handle.removeEventListener(t, stop); this.desk.save(); };
      handle.setPointerCapture(e.pointerId);
      handle.addEventListener("pointermove", go);
      for (const t of ["pointerup", "pointercancel"]) handle.addEventListener(t, stop);
    });
  }

  dragDialog() {
    this.head.addEventListener("pointerdown", (e) => {
      if (e.button || e.target.closest("button")) return;
      const k = this.desk.scale, [x, y] = (this.node.style.translate || "0px 0px").split(" ").map(parseFloat);
      const go = (v) => { this.node.style.translate = `${x + (v.clientX - e.clientX) / k}px ${(y || 0) + (v.clientY - e.clientY) / k}px`; };
      this.head.setPointerCapture(e.pointerId);
      this.head.addEventListener("pointermove", go);
      this.head.addEventListener("lostpointercapture", () => this.head.removeEventListener("pointermove", go), { once: true });
    });
  }

  /** Move and Size of the window menu: arrow keys, or the pointer without holding a button. */
  steer(what) {
    const { desk, node } = this, was = { ...this.box }, s = this.size(), root = desk.root;
    let from;
    if (what === "size") this.place({ w: s.w, h: s.h });
    const add = (dx, dy, o = this.size()) => this.place(what === "move" ? { x: o.x + dx, y: o.y + dy } : { w: o.w + dx, h: o.h + dy });
    const end = (keep) => {
      node.classList.remove("is-moving");
      root.removeEventListener("keydown", key, true); root.removeEventListener("pointermove", go, true); root.removeEventListener("pointerdown", click, true); node.removeEventListener("focusout", end);
      if (!keep) { this.box = { ...was }; this.place(); }
      desk.save();
    };
    const key = (e) => {
      const d = e.shiftKey ? 1 : 10, a = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d] }[e.key];
      if (a) add(...a); else if (e.key === "Enter" || e.key === "Escape") end(e.key === "Enter"); else return;
      e.preventDefault(); e.stopPropagation();
    };
    const go = (e) => { from ||= [e.clientX, e.clientY]; add((e.clientX - from[0]) / desk.scale, (e.clientY - from[1]) / desk.scale, s); };
    const click = (e) => { e.preventDefault(); e.stopPropagation(); if (e.pointerType === "touch") { const r = desk.area.getBoundingClientRect(); this.place(what === "move" ? { x: (e.clientX - r.left) / desk.scale - 20, y: (e.clientY - r.top) / desk.scale - 9 } : { w: (e.clientX - r.left) / desk.scale - s.x, h: (e.clientY - r.top) / desk.scale - s.y }); } end(true); };
    node.focus({ preventScroll: true });
    node.classList.add("is-moving");
    desk.say(word(root, "keys"));
    root.addEventListener("keydown", key, true); root.addEventListener("pointermove", go, true); root.addEventListener("pointerdown", click, true); node.addEventListener("focusout", end);
  }

  /** calm: the window comes without taking the focus. */
  open({ calm: quiet = false } = {}) {
    const { desk, node } = this;
    if (node.tagName === "DIALOG") { if (!node.open) { this.from = document.activeElement; node.showModal(); } return this; }
    const was = this.state;
    if (!quiet && !node.contains(document.activeElement)) this.from = document.activeElement;
    node.hidden = false;
    this.state = "open";
    if (was === "closed") {
      this.task = make("button", { type: "button", "aria-pressed": "false", onclick: () => (desk.active === this ? this.minimise() : this.open()) }, picture(this.icon) || "", make("span", {}, this.title));
      desk.tasks.append(this.task);
      if (!this.placed) { this.placed = true; desk.lay(this); }
    }
    desk.activate(this);
    if (!quiet) (node.querySelector("[autofocus]") || node).focus({ preventScroll: true });
    if (was !== "open" && !quiet) desk.fly(was === "closed" ? this.from : this.task, node);
    if (was !== "open") { this.tell("open"); this.overflow(); }
    desk.save();
    return this;
  }

  /** A page that scrolls has to be reachable with Tab. */
  overflow() {
    const b = this.body, long = b.scrollHeight > b.clientHeight + 1 || b.scrollWidth > b.clientWidth + 1;
    if (long) { b.tabIndex = 0; b.setAttribute("role", "group"); b.setAttribute("aria-labelledby", this.heading.id); } else if (b.getAttribute("role") === "group") { b.removeAttribute("tabindex"); b.removeAttribute("role"); b.removeAttribute("aria-labelledby"); }
  }

  tell(name, cancelable = false) { return this.node.dispatchEvent(new CustomEvent("d95:" + name, { bubbles: true, cancelable, detail: this })); }

  minimise() {
    if (this.state !== "open") return;
    this.desk.fly(this.node, this.task);
    this.node.hidden = true;
    this.state = "minimised";
    this.desk.say(`${this.title} ${word(this.desk.root, "minimised")}`);
    this.desk.next(this.task);
    this.tell("minimise");
    this.desk.save();
  }

  maximise(on = !this.max) {
    if (this.fixed) return;
    this.max = on;
    this.node.classList.toggle("is-max", on);
    const name = on ? "restore" : "maximise";
    this.big.setAttribute("aria-label", word(this.desk.root, name));
    this.big.replaceChildren(sign(name));
    this.desk.cover();
    this.overflow();
    this.desk.save();
  }

  /** The event d95:close can be stopped with preventDefault(), for example while a text is not saved. */
  close() {
    if (this.node.tagName === "DIALOG") { this.node.close(); return true; }
    if (this.state === "closed" || !this.tell("close", true)) return false;
    this.node.hidden = true;
    this.state = "closed";
    this.task.remove();
    this.desk.say(`${this.title} ${word(this.desk.root, "closed")}`);
    this.desk.next(this.from);
    this.desk.save();
    return true;
  }
}

/* ---------- the desktop ---------- */
class Desk {
  constructor(root) {
    Object.assign(this, { root, wins: [], z: 10, active: null });
    const w = (k) => word(root, k), icons = root.querySelector(":scope > .d95-icons"), start = root.querySelector(":scope > .d95-start"), nodes = [...root.querySelectorAll(":scope > .d95-window")];
    root.classList.add("d95");
    this.area = make("div", { class: "d95-area" }, [...root.childNodes]);
    this.tasks = make("div", { class: "d95-tasks", role: "group", "aria-label": w("open") });
    this.clock = make("time", { class: "d95-clock" });
    this.bar = make("nav", { class: "d95-taskbar", "aria-label": w("taskbar") }, this.tasks, this.clock);
    this.voice = make("div", { class: "d95-say", role: "status" });
    root.append(this.area, this.bar, this.voice);
    if (root.dataset.taskbar === "off") this.bar.hidden = true;
    this.icons = icons;
    if (icons) this.arrows(icons);
    if (start) this.startMenu(start);
    this.tick();
    this.memory = root.hasAttribute("data-remember") ? `d95:${root.dataset.remember || root.id || "desktop"}` : null;
    let old = {};
    try { old = JSON.parse(localStorage.getItem(this.memory)) || {}; } catch { /* no storage, or a damaged entry */ }
    this.measure();
    root.dataset.ready = "";
    this.measure();
    for (const n of nodes) this.add(n);
    const open = this.wins.filter((v) => v.node.tagName !== "DIALOG" && (old[v.id] ? old[v.id].state !== "closed" : !v.node.hasAttribute("data-closed"))).sort((a, b) => (old[a.id]?.z ?? 0) - (old[b.id]?.z ?? 0));
    for (const v of this.wins) if (!open.includes(v)) v.node.hidden = true;
    for (const v of open) {
      const m = old[v.id];
      if (m?.box) { Object.assign(v.box, m.box); }
      v.open({ calm: true });
      if (m?.max || v.node.hasAttribute("data-maximised")) v.maximise(true);
      if (m?.state === "minimised" || v.node.hasAttribute("data-minimised")) { v.node.hidden = true; v.state = "minimised"; }
    }
    this.top();
    this.loaded = true;
    root.addEventListener("click", (e) => this.link(e));
    root.addEventListener("keydown", (e) => { if (e.key === "F6" && !e.ctrlKey && !e.altKey && !e.metaKey && this.switch(e.shiftKey ? -1 : 1)) e.preventDefault(); });
    this.area.addEventListener("pointerdown", (e) => { if (e.target === this.area || e.target === icons) this.activate(null); });
    new ResizeObserver(() => { this.measure(); for (const v of this.wins) if (v.placed) { v.place(); v.overflow(); } }).observe(root);
    if (location.hash.length > 1 && this.find(decodeURIComponent(location.hash.slice(1)))) this.open(decodeURIComponent(location.hash.slice(1)));
  }

  /** Pixels of the screen for one pixel of the desktop. */
  get scale() { return this.root.getBoundingClientRect().width / this.root.offsetWidth || 1; }

  measure() {
    this.phone = this.root.offsetWidth < 480;
    this.root.classList.toggle("is-phone", this.phone);
    this.cover();
  }

  /** On a phone, and when the active window is maximised, everything behind it is taken away from Tab and from the screen reader. */
  cover() {
    for (const v of this.wins) v.node.classList.toggle("is-max", v.max || (this.phone && v.node.tagName !== "DIALOG"));
    this.area.classList.toggle("is-covered", !!this.active && (this.phone || this.active.max));
  }

  add(node) { const v = new Win(this, node); this.wins.push(v); return v; }
  find(what) { return this.wins.find((v) => v.id === what || v.node === what); }

  /** open("id") shows a window of the page. open({ id, title, icon, body, x, y, w, h, fixed }) makes a new one. */
  open(what) {
    if (typeof what !== "object" || what instanceof Element) return this.find(what)?.open();
    const known = what.id && this.find(what.id);
    if (known) return known.open();
    const { id, title = "", icon, body = "", x, y, w, h, fixed } = what;
    const node = make("section", { id, "data-icon": icon, "data-x": x, "data-y": y, "data-w": w, "data-h": h, "data-fixed": fixed }, make("h2", {}, title), body);
    node.hidden = true;
    this.area.append(node);
    return this.add(node).open();
  }

  /** The first place of a window: what the page asks for, or a cascade beside the shortcuts. */
  lay(v) {
    const n = this.wins.filter((o) => o.placed).length - 1, W = this.area.offsetWidth, H = this.area.offsetHeight, side = this.icons ? 92 : 12, b = v.box;
    if (b.w === undefined && v.node.offsetWidth > W - 8) b.w = W - 8;
    v.place({ x: b.x ?? within(side + (n % 7) * 24, 0, W - v.node.offsetWidth), y: b.y ?? within(12 + (n % 7) * 24, 0, H - v.node.offsetHeight) });
  }

  activate(v) {
    this.active = v;
    if (v) v.node.style.zIndex = v.z = ++this.z;
    for (const o of this.wins) { o.node.classList.toggle("is-active", o === v); o.task?.setAttribute("aria-pressed", String(o === v)); }
    this.cover();
    if (v) v.tell("focus");
  }

  top() { this.activate(this.wins.filter((v) => v.state === "open").sort((a, b) => b.z - a.z)[0] || null); return this.active; }

  /** After a window has gone: back to where the visitor came from, to the next window or to the desktop. */
  next(from) {
    const v = this.top(), home = [from, v?.node, this.icons?.querySelector("a"), this.bar.querySelector("button")].find((n) => n?.isConnected && n !== document.body && n.checkVisibility?.({ visibilityProperty: true }) !== false && !n.closest("[hidden]"));
    home?.focus({ preventScroll: true });
  }

  /** F6 and Shift+F6 walk through all windows, the small panel shows where you are. */
  switch(step) {
    const all = this.wins.filter((v) => v.state !== "closed");
    if (!all.length || this.root.querySelector("dialog[open]")) return false;
    const v = all[(all.indexOf(this.active) + step + all.length) % all.length];
    v.open();
    this.panel?.remove();
    this.panel = make("div", { class: "d95-switch", "aria-hidden": "true" }, make("div", {}, all.map((o) => make("i", { class: o === v ? "on" : "" }, picture(o.icon?.replace("-16.", ".")) || ""))), make("p", {}, v.title));
    this.root.append(this.panel);
    clearTimeout(this.gone);
    this.gone = setTimeout(() => this.panel.remove(), 900);
    return true;
  }

  /** <a href="#id"> opens the window with this id. */
  link(e) {
    const a = e.target.closest("a[href^='#'], [data-open], [data-scheme-to]");
    if (!a || e.defaultPrevented) return;
    if (a.dataset.schemeTo !== undefined) { this.scheme(a.dataset.schemeTo); return; }
    const v = this.find(a.dataset.open || decodeURIComponent(a.getAttribute("href").slice(1)));
    if (!v) return;
    e.preventDefault();
    if (v.state === "open") v.from = a;
    v.open();
  }

  /** "" follows the system again. */
  scheme(name) { if (name) this.root.dataset.scheme = name; else delete this.root.dataset.scheme; this.save(); }

  arrows(ul) {
    ul.addEventListener("keydown", (e) => {
      const me = e.target.closest("a"), way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], all = [...ul.querySelectorAll("a")];
      if (!me) return;
      const [dx, dy] = way || [0, 0], at = (n) => { const r = n.getBoundingClientRect(); return [r.left, r.top]; }, [x, y] = at(me);
      const n = way ? all.map((o) => [o, at(o)[0] - x, at(o)[1] - y]).filter(([, a, b]) => a * dx + b * dy > 0).map(([o, a, b]) => [o, Math.abs(a) * (dx ? 1 : 4) + Math.abs(b) * (dy ? 1 : 4)]).sort((a, b) => a[1] - b[1])[0]?.[0] : letter(all, all.indexOf(me), e.key);
      if (way) e.preventDefault();
      n?.focus();
    });
  }

  popup(ul, opener) {
    const hide = (back) => { if (ul.hidden) return; ul.hidden = true; opener().setAttribute("aria-expanded", "false"); if (back) opener().focus({ preventScroll: true }); };
    const menu = new Menu(ul, hide);
    document.addEventListener("pointerdown", (e) => { if (!ul.contains(e.target) && !opener()?.contains(e.target)) hide(false); });
    ul.hidden = true;
    return () => { if (!ul.hidden) { menu.shut(); return; } ul.hidden = false; opener().setAttribute("aria-expanded", "true"); itemsOf(ul)[0]?.focus({ preventScroll: true }); };
  }

  startMenu(ul) {
    ul.classList.add("d95-menu");
    const text = ul.dataset.label || word(this.root, "start");
    ul.setAttribute("aria-label", text);
    this.root.append(ul);
    const show = this.popup(ul, () => this.go);
    this.go = make("button", { type: "button", class: "d95-go", "aria-haspopup": "menu", "aria-expanded": "false", onclick: show }, picture(ul.dataset.icon) || "", text);
    this.bar.prepend(this.go);
  }

  windowMenu(v) {
    if (!this.sys) {
      const item = (name, fn) => make("li", {}, make("button", { type: "button", "data-do": name, onclick: () => fn(this.of) }, word(this.root, name)));
      this.sys = make("ul", { class: "d95-menu", "aria-label": word(this.root, "menu") }, item("move", (o) => o.steer("move")), item("size", (o) => o.steer("size")), item("minimise", (o) => o.minimise()), item("maximise", (o) => o.maximise()), make("li", {}, make("hr")), item("close", (o) => o.close()));
      this.root.append(this.sys);
      this.showSys = this.popup(this.sys, () => this.of?.sys);
    }
    this.of = v;
    for (const b of this.sys.querySelectorAll("button")) {
      const off = (b.dataset.do === "move" && (v.max || this.phone)) || (b.dataset.do === "size" && (v.max || v.fixed || this.phone)) || (b.dataset.do === "maximise" && (v.fixed || this.phone));
      b.setAttribute("aria-disabled", String(off));
      if (b.dataset.do === "maximise") b.textContent = word(this.root, v.max ? "restore" : "maximise");
    }
    const a = v.sys.getBoundingClientRect(), r = this.root.getBoundingClientRect(), k = this.scale;
    this.showSys();
    this.sys.style.left = within((a.left - r.left) / k - 2, 0, this.root.offsetWidth - this.sys.offsetWidth) + "px";
    this.sys.style.top = within((a.bottom - r.top) / k + 2, 0, this.root.offsetHeight - this.sys.offsetHeight) + "px";
  }

  /** The title bar flies from the shortcut to the window. Not when the visitor asked for less motion. */
  fly(from, to) {
    if (calm() || !this.loaded || !from?.isConnected || from === document.body || !to) return;
    const k = this.scale, r = this.root.getBoundingClientRect(), at = (n) => { const b = n.getBoundingClientRect(); return [(b.left - r.left) / k, (b.top - r.top) / k, b.width / k]; }, a = at(from), b = at(to);
    if (!a[2] || !b[2]) return;
    const bar = make("div", { class: "d95-fly" });
    bar.style.width = "100px";
    this.root.append(bar);
    const pose = ([x, y, w]) => ({ transform: `translate(${x}px, ${y}px) scaleX(${w / 100})` }), run = bar.animate([pose(a), pose(b)], { duration: 170, easing: "steps(9)" });
    run.onfinish = run.oncancel = () => bar.remove();
  }

  say(text) { this.voice.textContent = ""; clearTimeout(this.said); this.said = setTimeout(() => { this.voice.textContent = text; }, 60); }

  tick() {
    const d = new Date();
    this.clock.textContent = [d.getHours(), d.getMinutes()].map((n) => String(n).padStart(2, "0")).join(":");
    setTimeout(() => this.tick(), 60000 - (d % 60000));
  }

  /** Only with data-remember: place, size and state of the windows stay in localStorage of this browser. */
  save() {
    if (!this.memory || !this.loaded) return;
    const all = Object.fromEntries(this.wins.filter((v) => v.node.tagName !== "DIALOG").map((v) => [v.id, { box: v.placed ? v.box : undefined, state: v.state, max: v.max, z: v.z }]));
    try { localStorage.setItem(this.memory, JSON.stringify(all)); } catch { /* private mode or full */ }
  }
}

/* ---------- questions ---------- */
/** dialog({ title, text, icon: "info" | "question" | "warning" | "error", buttons: ["Yes", "No"] }) gives the text of the button, or null after Escape. */
function dialog({ title = document.title, text = "", icon = "info", buttons, desk = desks[0] } = {}) {
  const home = desk?.root || document.querySelector(".d95") || document.body, words = make("p", {}, text), names = buttons || [word(home, "ok")];
  return new Promise((done) => {
    const node = make("dialog", { class: "d95-window", role: icon === "info" || icon === "question" ? "dialog" : "alertdialog", "aria-describedby": idOf(words, "text") }, make("h2", {}, title),
      make("div", { class: "d95-ask" }, svg(32, 32, ASK[icon] || ASK.info), words), make("div", { class: "d95-row" }, names.map((n, i) => make("button", { type: "button", class: i ? null : "d95-default", autofocus: !i, onclick: () => node.close(n) }, n))));
    home.append(node);
    const back = document.activeElement;
    new Win(desk || { root: home, scale: 1 }, node);
    node.addEventListener("close", () => { node.remove(); if (back?.isConnected) back.focus({ preventScroll: true }); done(names.includes(node.returnValue) ? node.returnValue : null); });
    node.showModal();
  });
}

const desks = [];
/** Runs by itself when the page is ready. */
function start() {
  for (const n of document.querySelectorAll(".d95-desktop:not([data-ready])")) desks.push(new Desk(n));
  for (const n of document.querySelectorAll(".d95")) upgrade(n);
  document.dispatchEvent(new CustomEvent("d95:ready", { detail: desks }));
}
globalThis.Desktop95 = { desks, dialog, upgrade, words: WORDS, open: (what) => desks[0]?.open(what), scheme: (name) => desks[0]?.scheme(name) };
let begun = false;
const begin = () => { if (!begun) { begun = true; start(); } };
if (document.readyState === "complete") begin(); else { document.addEventListener("DOMContentLoaded", begin); addEventListener("load", begin); }
})();
