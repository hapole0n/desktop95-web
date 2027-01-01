/* The table of the contrast: reads the colours of every scheme from the style sheet that is loaded. tools/contrast.mjs computes the same from the file. */
(() => {
"use strict";
const PAIRS = [
  ["ink", "face", "Text on windows", 4.5], ["dim", "face", "Secondary text", 4.5], ["link", "face", "Links in a window", 4.5], ["paper-ink", "paper", "Text on paper", 4.5], ["link", "paper", "Links on paper", 4.5],
  ["title-ink", "title", "Active title", 4.5], ["idle-ink", "idle", "Inactive title", 4.5], ["mark-ink", "mark", "Chosen line", 4.5], ["desk-ink", "desk", "Shortcuts", 4.5], ["tip-ink", "tip", "Tooltip", 4.5], ["dark hilight", "face", "Edges", 3],
];
const light = (c) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const luminance = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => light(parseInt(hex.slice(i, i + 2), 16))); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const cell = (tag, text, scope) => { const n = document.createElement(tag); n.textContent = text; if (scope) n.scope = scope; return n; };

const table = document.getElementById("table"), names = ["classic", "forest", "plum", "sand", "night"], head = table.createTHead().insertRow(), body = table.createTBody();
head.append(cell("th", "Where", "col"), ...names.map((n) => cell("th", n, "col")));
const colours = names.map((n) => { const probe = document.createElement("i"); probe.className = "d95"; probe.dataset.scheme = n; probe.hidden = true; document.body.append(probe); const css = getComputedStyle(probe), of = (k) => css.getPropertyValue(`--d95-${k}`).trim(); return { of, probe }; });
let lowest = { value: Infinity };
for (const [text, on, where, need] of PAIRS) {
  const row = body.insertRow();
  row.append(cell("th", where, "row"));
  colours.forEach(({ of }, i) => {
    const ink = text.split(" ").sort((a, b) => contrast(of(b), of(on)) - contrast(of(a), of(on)))[0], value = Math.floor(contrast(of(ink), of(on)) * 100) / 100, td = cell("td", value.toFixed(2));
    td.style.cssText = need === 3 ? `color:${of("ink")};background:${of(on)};box-shadow:inset 4px 0 ${of(ink)}` : `color:${of(ink)};background:${of(on)}`; // an edge is shown as a line
    td.dataset.need = need;
    row.append(td);
    if (need === 4.5 && value < lowest.value) lowest = { value, where, name: names[i] };
  });
}
for (const { probe } of colours) probe.remove();
document.getElementById("lowest").textContent = `Lowest contrast of a text: ${lowest.value.toFixed(2)} (${lowest.where.toLowerCase()}, ${lowest.name}).`;
})();
