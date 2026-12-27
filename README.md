**English** | [Polski](README.pl.md)

# desktop95-web

<picture>
  <source srcset="docs/assets/banner.avif" type="image/avif">
  <img src="docs/assets/banner.webp" width="840" alt="The demo page at work: a shortcut opens a film window, the window is dragged, the start menu opens a window with buttons and fields next to their HTML, then the colours of the whole desktop change">
</picture>

[![CI](https://github.com/hapole0n/desktop95-web/actions/workflows/ci.yml/badge.svg)](https://github.com/hapole0n/desktop95-web/actions/workflows/ci.yml)
[![Licence: MIT](https://img.shields.io/badge/licence-MIT-000080)](LICENSE)
[![No dependencies](https://img.shields.io/badge/dependencies-0-008080)](package.json)

desktop95-web turns plain HTML into a desktop from 1995: windows that move, a taskbar, menus, fields, films and photos.
It is **one CSS file and one JavaScript file**, @CSS_KB@ KB and @JS_KB@ KB packed, without a framework and without a build.
The film above is the demo page of this repository, [index.html](index.html).

## A window in one minute

```bash
mkdir my-desktop && cd my-desktop
for f in hello.html desktop95.css desktop95.js; do
  curl -fsSO https://raw.githubusercontent.com/hapole0n/desktop95-web/main/$f
done
```

Open `hello.html` with a double click, a server is not needed. This is the whole page:

```html
@HELLO@```

The first heading of a section is the title of the window, `href="#hello"` opens it. The [test](tests/first-window.spec.mjs) of this
promise copies the three files into an empty folder, opens the page without a server, drags the window, closes it and opens it again.
It also compares the text above with the file.

## Two modes

**A desktop**, `<body class="d95-desktop">`. Windows lie on it and move. On a phone every window fills the screen, one at a time.

**A long page**, `<body class="d95-page">`. It scrolls like any other page, every window is a section and the taskbar is the menu.
A window rolls up to its title or fills the screen. Without JavaScript the page is complete and the menu still works.

<picture>
  <source srcset="docs/assets/page.avif" type="image/avif">
  <img src="docs/assets/page.webp" width="840" alt="The long page scrolls, the title of the window in the upper third turns blue and its button in the taskbar is pressed. The film window fills the screen and goes back, a photo opens in a window">
</picture>

The page in the film is [examples/page.html](examples/page.html), its Polish twin is [page.pl.html](examples/page.pl.html). The balls
are computed by [90 lines of JavaScript](demo/balls.mjs). A portfolio in 40 lines: [examples/portfolio.html](examples/portfolio.html).

## The parts

| | |
|---|---|
| ![Buttons, radio buttons, a check box, fields, a slider and a progress bar, on the right their HTML](docs/assets/controls.webp) | ![A window with a menu bar, an open menu with check marks, a toolbar and a status bar](docs/assets/menus.webp) |
| ![A list of printers, a table and a tree, on the right their HTML](docs/assets/lists.webp) | ![Tabs, on the right their HTML](docs/assets/tabs.webp) |
| ![Six buttons with small pictures of the colour schemes](docs/assets/colours.webp) | ![Four photos of chrome balls in sunken frames, on the right their HTML](docs/assets/photos.webp) |

Buttons, fields, check boxes, sliders and progress bars are ordinary HTML elements without a class. The rest has a class or an attribute:

| HTML | What it becomes |
|---|---|
| `<section class="d95-window" id="a"><h2>...</h2>` | a window, `data-x`, `data-y`, `data-w`, `data-h` say where, `data-closed` keeps it closed at first, `data-fixed` keeps its size |
| `<ul class="d95-icons"><li><a href="#a"><img ...>name</a>` | shortcuts, a link to any other page works too |
| `<ul class="d95-menubar"><li><button>File</button><ul>...` | a menu bar with submenus, `aria-checked` gives a check mark, `data-group` makes one of many |
| `<nav class="d95-taskbar"><ul class="d95-start">...` | the start menu, `<div class="d95-tray">` is the corner with the clock |
| `<div class="d95-tabs"><section data-tab="Name">` | tabs |
| `<ul class="d95-list" data-label="Cities">` | a list with one choice, sends `change`, the value is in `data-value` |
| `<figure class="d95-player"><video ...>` | a film with its own buttons, `data-autoplay` plays only while it is on the screen |
| `<ul class="d95-photos"><li><a href="large.jpg"><img ...>` | photos that open in a window |
| `data-tip="text"` | a tooltip |
| `data-remember` on the desktop | windows come back where they were left. Without it nothing is stored |
| `data-scheme="forest"` on `<html>` | colours: `classic`, `forest`, `plum`, `sand`, `night`. Without it the page follows the dark mode of the system |

```js
const answer = await Desktop95.dialog({ title: "Disk", text: "Print anyway?", icon: "warning", buttons: ["Print", "Cancel"] });
Desktop95.open({ id: "log", title: "log.txt", body: "made by a script", x: 200, y: 80, w: 300 });
document.addEventListener("d95:close", (e) => { if (notSaved) e.preventDefault(); });
```

With a bundler: `npm install github:hapole0n/desktop95-web`, then `import { open, dialog } from "desktop95-web"` and
`import "desktop95-web/desktop95.css"`.

## Without a mouse

<picture>
  <source srcset="docs/assets/keyboard.avif" type="image/avif">
  <img src="docs/assets/keyboard.webp" width="840" alt="Only keys, each one is shown in the corner: arrows walk over the shortcuts, Enter opens a window, its menu moves it, arrows walk through the menu bar, F6 changes the window">
</picture>

| Where | Keys |
|---|---|
| everywhere | F6 and Shift+F6: next window |
| shortcuts, menus, lists | arrow keys, or the first letter of the name |
| picture in the title bar | Enter opens the menu of the window, Move and Size work with the arrow keys |
| menus, tabs, photos | Home, End, Escape as in other programs |

A window is a region with a name, its buttons say "Close hello.txt", closing is announced, and the focus returns to the shortcut
that opened the window. What lies behind a full window cannot be reached with Tab. For people who point but cannot drag, Move in
the menu of the window follows the pointer until the next click.

The lowest contrast of a text is @LOW@ to 1 (@LOW_WHERE@), 4.5 is needed. The inactive title was 2.2 to 1 in 1995, light grey on
grey, so here it is white on a darker grey. [demo/accessibility.html](demo/accessibility.html) computes the table in your browser.

## On a phone

| | | |
|---|---|---|
| ![The long page at 390 pixels](docs/assets/phone-page.webp) | ![Its start menu with all sections](docs/assets/phone-start.webp) | ![A window of the demo with buttons and fields](docs/assets/phone-controls.webp) |

One pixel of 1995 has to cover a whole number of real pixels, or lines and icons get uneven. So the style sheet enlarges by 1.33 on a
screen with three real pixels for a CSS pixel, by 1.5 on a screen with two, and by 1.45 to 1.52 on the uneven screens between them.
Everything that can be touched is at least 24 pixels high and wide, a test measures it.

## How exact it is

<!-- in depth -->
A raised edge has two lines of light and two of shadow. Windows and buttons look the same at first, but the two light lines stand in
a different order: a window begins with light grey and then white, a button with white and then light grey. A push button that is
pressed has no light at all, only a black and a grey line, while the small buttons in the title bar sink. The frame of a window that
can be resized is 4 pixels, of a dialog 3. The check mark is a polygon with 28 corners on 7 x 7 pixels, a radio button is three
discs that are cut out pixel by pixel. So the colours can change, there are no pictures in it. Only the arrows of the scroll bars and of the
drop-down list are small SVG files inside the style sheet.

What differs from 1995 on purpose: letters of 12 pixels, not 11, long texts of 15 or 16, no light grey titles, and a dark scheme.

**Pixel letters.** A browser smooths letters, and nothing in CSS switches this off. `desktop95-pixel.css` (optional, load it after `desktop95.css`) brings
fonts whose letters are made of squares, one square for one pixel. On Linux they came out bent: "HTM L", "everywindow". FreeType saw a font without
instructions and tried to make it sharper by itself. The fonts now carry a program of 12 bytes that does nothing, and
that is enough to be left alone. [tools/make_fonts.py](tools/make_fonts.py) makes them from the Liberation fonts, with all letters of Central Europe and Cyrillic.

## Size and speed

@SPEED@

From the moment the HTML is there until every window can be used, median of 21 loads, @BROWSER@ on @CORES@ processor cores that were shared with
other work. All numbers are in [results.json](results.json), `node tools/measure.mjs` measures again. CI fails when a file grows over its budget.

## What went wrong and what I changed

| Mistake | How it showed | Now |
|---|---|---|
| the script was a module | a page opened with a double click stayed empty, browsers do not load modules from a folder | a classic script, `desktop95.mjs` is there for `import` |
| the start menu lay behind the window | only on a phone, where a window fills the screen | the windows have their own stack, a test opens the menu over a full window |
| every message dimmed the desktop with a pattern of dots | the text of the windows behind it became unreadable | nothing is dimmed, as in 1995, a click beside the question makes its title blink |
@MISTAKES@

## Others

There are older kits, named here from memory: 98.css and XP.css are style sheets that dress plain HTML and leave windows and menus to you.
os-gui is a JavaScript library with menus and windows. Here both parts are in one set, it has a mode for long pages and for phones,
and keyboard and screen reader are part of the tests.

## Run it

```bash
git clone https://github.com/hapole0n/desktop95-web
cd desktop95-web
npm ci
npx playwright install chromium
npm test                      # size budget, then @TESTS@ tests in Chromium
node tools/serve.mjs          # prints the address of the demo, a double click on index.html works too
```

`node tools/film.mjs` records the films of this page. It moves the clock of the page by 1/25 of a second and takes a picture, frame after frame,
so a slow computer gives the same film as a fast one.

```text
desktop95.css          the look            desktop95-pixel.css, fonts/   pixel letters, optional
desktop95.js           the behaviour       desktop95.mjs                 the same for import
hello.html             the first window    index.html, demo/             every part with its code
examples/              portfolio, page     icons/                        31 icons, 32 x 32 and 16 x 16
tests/                 Playwright, axe     tools/                        size, contrast, films, fonts
```

## Limitations

@LIMITS@

Ideas for later: several choices in a list, resizing at the left and upper edge, a table that sorts, context menus.

## About

Part of my portfolio, December 2026. My [website](https://hapole0n.github.io) is a desktop of the same kind, this repository is its general part, written
new and small. See also [desktop95-films](https://github.com/hapole0n/desktop95-films): films of such a desktop for README files.

Code and icons: MIT licence. Pixel letters: [SIL Open Font License](fonts/OFL.txt). Films in full quality are in the
[release](https://github.com/hapole0n/desktop95-web/releases/latest). Contact: mail@kropyva.com
