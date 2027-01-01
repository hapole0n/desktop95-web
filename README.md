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
It is **one CSS file and one JavaScript file**, 10 KB and 18 KB packed, without a framework and without a build.
The film above is the demo page of this repository, [index.html](index.html). You can [try it in the browser](https://hapole0n.github.io/desktop95-web/).

## A window in one minute

```bash
mkdir my-desktop && cd my-desktop
for f in hello.html desktop95.css desktop95.js; do
  curl -fsSO https://raw.githubusercontent.com/hapole0n/desktop95-web/main/$f
done
```

Open `hello.html` with a double click, a server is not needed. This is the whole page:

```html
<!doctype html>
<html lang="en" class="d95">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width">
  <title>My desktop</title>
  <link rel="stylesheet" href="desktop95.css">
  <script defer src="desktop95.js"></script>
</head>
<body class="d95-desktop">
  <ul class="d95-icons">
    <li><a href="#hello">hello.txt</a></li>
  </ul>
  <section class="d95-window" id="hello">
    <h1>hello.txt</h1>
    <p>This window moves, resizes, minimizes and closes.</p>
  </section>
</body>
</html>
```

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

The page in the film is [examples/page.html](examples/page.html), the Polish version is [page.pl.html](examples/page.pl.html). The balls
are computed by [90 lines of JavaScript](demo/balls.mjs). A portfolio in less than 40 lines: [examples/portfolio.html](examples/portfolio.html).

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
| `<ul class="d95-menubar"><li><button>File</button><ul>...` | a menu bar with submenus, `data-check="on"` gives a check mark, `data-group` makes one of many |
| `<nav class="d95-taskbar"><ul class="d95-start">...` | the start menu, `<div class="d95-tray">` is the corner with the clock |
| `<div class="d95-tabs"><div data-tab="Name">` | tabs |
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

All classes, attributes, events and variables are in [docs/reference.md](docs/reference.md). With a bundler: `npm install github:hapole0n/desktop95-web`,
then `import { open, dialog } from "desktop95-web"` and `import "desktop95-web/desktop95.css"`.

## Without a mouse

<picture>
  <source srcset="docs/assets/keyboard.avif" type="image/avif">
  <img src="docs/assets/keyboard.webp" width="840" alt="Only keys, each one is shown on a cap: arrows walk over the shortcuts, Enter opens a window, its menu moves it, arrows walk through the menu bar, F6 changes the window">
</picture>

| Where | Keys |
|---|---|
| on a desktop | F6: next window, Shift+F6: the one before |
| shortcuts, menus, lists | arrow keys, or the first letter of the name |
| picture in the title bar | Enter opens the menu of the window, Move and Size work with the arrow keys |
| menus, tabs | arrow keys, Home, End, in menus also Escape |
| photos | left and right arrow, Escape closes |

On a long page F6 stays with the browser, there the taskbar leads to the sections.

A window is a region with a name, its buttons say "Close hello.txt", closing is announced, and the focus returns to the shortcut
that opened the window. What lies behind a full window cannot be reached with Tab. For people who point but cannot drag, Move in
the menu of the window follows the pointer until the next click.

The lowest contrast of a text is 4.59 to 1 (links in a window, scheme forest), 4.5 is needed. The inactive title was 2.2 to 1 in 1995, light grey on
grey, so here it is white on a darker grey. [demo/accessibility.html](demo/accessibility.html) computes the table in your browser.

## On a phone

| | | |
|---|---|---|
| ![The long page at 390 pixels](docs/assets/phone-page.webp) | ![Its start menu with all sections](docs/assets/phone-start.webp) | ![A window of the demo with buttons and fields](docs/assets/phone-controls.webp) |

One pixel of 1995 has to cover a whole number of real pixels, or lines and icons get uneven. So the style sheet chooses the enlargement by
the screen, from 1.33 to 1.6: 1.33 on a screen with three real pixels for a CSS pixel, 1.5 on a screen with two. A test checks ten kinds of
screens. On a phone held upright buttons, fields, menus, tabs, lists and shortcuts are at least 24 pixels high and wide, a test measures it. On
a phone held sideways and on a tablet the smallest buttons have 24 x 22. Links inside a text or a table are lower, 17 to 19 pixels.

## How exact it is

A raised edge has two lines of light and two of shadow. Windows and buttons look the same at first, but the two light lines stand in
a different order: a window begins with light grey and then white, a button with white and then light grey. A push button that is
pressed has no light at all, only a black and a grey line, while the small buttons in the title bar sink. The frame of a window that
can be resized is 4 pixels, of a dialog 3. The check mark is a polygon with 28 corners on 7 x 7 pixels, a radio button is three
discs that are cut out pixel by pixel, the button of a drop-down list is nine areas of one colour each, one on another. There are no
pictures in the style sheet, so these parts take the colours of the scheme.

What differs from 1995 on purpose: letters of 12 pixels, not 11, long texts of 15 or 16, no light grey titles, and a dark scheme.

**Pixel letters.** A browser smooths letters, and standard CSS has no switch for this (`-webkit-font-smoothing` works only on macOS).
`desktop95-pixel.css` (optional, load it after `desktop95.css`) brings fonts whose letters are made of squares, one square for one pixel.
At first the spaces were uneven: "partswith", "everywindow". There were two reasons. FreeType, which draws the letters for the font, puts
"w" and "j" a whole pixel too far to the left. And Chromium on Linux rounds the width of every letter to whole CSS pixels, which goes wrong
when a page is enlarged: on the screens of phones a line of 330 pixels was 322 to 347 long. Now every letter stands in the middle of its
width, and `text-rendering: geometricPrecision` gives 330 on the six screens that were measured, 329.6 in the worst case.
[tools/make_fonts.py](tools/make_fonts.py) makes the fonts from the Liberation fonts. They have 435 characters: Latin with the letters of
Polish, Czech, Hungarian and Turkish, and Cyrillic from Ukrainian to Serbian. Where the system smooths letters in the colours of an
LCD screen, as Windows does by default, they get thin coloured edges.

## Size and speed

| File | Packed (gzip) | As it is |
|---|---:|---:|
| `desktop95.css` | 9.9 KB | 43.5 KB |
| `desktop95.js`, with its comments | 17.6 KB | 55.2 KB |
| pixel letters, optional | | 41.4 KB in 6 files |

| Windows on the page | Desktop | Long page |
|---|---:|---:|
| 1 | 4.2 ms | |
| 10 | 13.6 ms | 4.8 ms |
| 50 | 70 ms | 13.3 ms |

From the moment the HTML is there until every window can be used, median of 21 loads, Chromium 161 on two processor cores at a quiet moment.
When other programs kept the same cores busy, it took about twice as long. Sizes, times, contrast and the lengths of that line are in
[results.json](results.json), `node tools/measure.mjs` measures them again. CI fails when a file grows over its budget.

## What went wrong and what I changed

| Mistake | How it showed | Now |
|---|---|---|
| the plan was an ES module | a page opened with a double click stays empty: browsers do not load modules from a folder | a classic script, and `desktop95.mjs` for `import` |
| the start menu lay behind the window | only on a phone, where a window fills the screen | the windows have their own stack, a test opens the menu over a full window |
| a second click on Start opened the menu again | the focus leaves the menu before the click arrives, so the menu was already closed | the button remembers whether the menu was open when the pointer went down |
| every question dimmed the desktop with a pattern of dots | the text of the windows behind it could not be read | nothing is dimmed, as in 1995, a click beside the question makes its title blink |
| submenus unfolded inside the start menu | the tests asked whether they can be seen, not where, it showed only in the film of this page | they open beside the menu, a test measures the place |
| the long page moved a little when the script arrived | the test of the layout shift measured 0.0016: buttons under the film, start button, clock | the style sheet keeps their places free, the test allows less than 0.001 |
| the test pictures at 2x had no more pixels than those at 1x | nine of eleven pairs were the same file to the byte: Playwright saves one pixel for a CSS pixel unless it is told otherwise | the pictures keep the real pixels of the screen, 2x for the desktop, 3x for the phone |
| three golden pictures were right here and wrong on GitHub | the system there smooths letters in the colours of an LCD screen | the tests switch it off with `--disable-lcd-text` |
| in high contrast the progress bar, the scroll bars and the check marks in menus were gone | the system takes shadows and backgrounds away, and these parts had nothing else. For the check marks there was a rule that never worked, because `:is()` does not accept `::before` | the marks and the progress bar have the colours of the system, the scroll bars are those of the browser, two tests look at them |
| at the end of a long page the wrong title was sometimes blue | one test failed in 17 of 60 runs: two `IntersectionObserver` objects report in the same moment, and the browser does not promise an order | each one writes down only what it sees, one common function decides, a test forces the other order |

## Others

There are older kits, named here from memory. 98.css and XP.css are style sheets: they give plain HTML the look and leave the behaviour of
windows and menus to you. os-gui is a JavaScript library with menus and windows. Here both parts are in one set, it has a mode for long
pages and for phones, and the tests check the keyboard and what a screen reader gets.

## Run it

```bash
git clone https://github.com/hapole0n/desktop95-web
cd desktop95-web
npm ci
npx playwright install chromium
npm test                      # size budget, then 108 tests in Chromium
node tests/firefox.mjs        # a short test in Firefox, needs geckodriver
node tools/serve.mjs          # prints the address of the demo, a double click on index.html works too
```

`node tools/film.mjs shoot banner FOLDER` takes the frames of a film of this page (also `page` and `keyboard`), `encode` makes AVIF, WebP
and MP4 of them with ffmpeg and img2webp. The program moves the clock of the page by 1/25 of a second and takes a picture, frame after
frame, so a slow computer gives the same film as a fast one.

```text
desktop95.css          the look            desktop95-pixel.css, fonts/   pixel letters, optional
desktop95.js           the behaviour       desktop95.mjs                 the same for import
hello.html             the first window    index.html, demo/             every part with its code
examples/              portfolio, page     icons/                        30 icons, 32 x 32 and 16 x 16
tests/                 Playwright, axe     tools/                        size, contrast, films, fonts
docs/reference.md      every class, attribute and event
```

## Limitations

- Tested in Chromium, in Firefox 162 only with a [short test](tests/firefox.mjs). Safari was not tested at all, and nobody has listened to the pages with a real screen reader yet: the tests read the accessibility tree and run the axe rules.
- The style sheet needs browsers from 2024 on, because of `zoom` and `:has()`.
- With a mouse the buttons in the title bar are 16 x 14 pixels, as in 1995. WCAG 2.2 asks for 24. For fingers they are larger by themselves, `data-size="large"` makes them larger for everybody.
- In Firefox scroll bars have the right colours but not the arrows, it knows only two colours for them.

Ideas for later: smooth letters of 17 pixels on a light page with the same windows and buttons, several choices in a list, resizing at the left
and upper edge, a table that sorts, context menus.

## About

Part of my portfolio, December 2026 and January 2027. My [website](https://hapole0n.github.io) is a desktop of the same kind, this repository is its general part, rewritten
and kept small. See also [desktop95-films](https://github.com/hapole0n/desktop95-films): films of such a desktop for README files.

Code and icons: MIT licence. Pixel letters: [SIL Open Font License](fonts/OFL.txt). Films in full quality are in the
[release](https://github.com/hapole0n/desktop95-web/releases/latest). Contact: mail@kropyva.com
