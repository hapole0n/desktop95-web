# Reference

Every class, attribute, event and variable. For the first steps see the [README](../README.md), for each part with its code open [index.html](../index.html).

## Files

| File | Needed |
|---|---|
| `desktop95.css` | always. Without the script the pages stay readable, menus open with the mouse and with Tab |
| `desktop95.js` | for everything that moves. A classic script, put `defer` on it |
| `desktop95.mjs` | instead of the script tag, for `import` |
| `desktop95-pixel.css`, `fonts/` | only for pixel letters, after `desktop95.css` |
| `icons/` | 30 icons, `name.png` with 32 x 32 pixels, `name-16.png` with 16 x 16. Any other pictures work too |

`class="d95"` on `<html>` gives the look to the whole page, scroll bars included. On another element it gives the look only to what is inside.

## A desktop

```html
<html lang="en" class="d95">
<body class="d95-desktop">
  <ul class="d95-icons"> shortcuts </ul>
  <section class="d95-window" id="one"> <h2>title</h2> anything </section>
  <nav class="d95-taskbar"> optional, see below </nav>
</body>
```

A desktop can also be a part of a page: `<div class="d95-desktop" style="height: 500px">`.

| Attribute of the desktop | |
|---|---|
| `data-remember="name"` | place, size and state of the windows are kept in `localStorage` under `d95:name`. Without the attribute nothing is stored |
| `data-drag="outline"` | while a window is dragged only its outline moves, as in 1995 |
| `data-taskbar="off"` | no taskbar |

| Attribute of a window | |
|---|---|
| `data-x`, `data-y`, `data-w`, `data-h` | place and size in pixels of the desktop. Without them windows form a cascade and take the size of their content, up to 460 pixels wide |
| `data-closed`, `data-minimized`, `data-maximized` | the state at the beginning. An address that ends with `#id` opens the window anyway |
| `data-dim` on a `<dialog class="d95-window">` | the desktop behind it is dimmed with a pattern of dots |
| `data-fixed` | the size cannot be changed |
| `data-flush` | the content touches the frame: a page, a picture, a film |

The first `h1`, `h2` or `h3` of the window is its title, an `<img>` in it becomes the button with the menu of the window. These parts have their own
place: `.d95-menubar` and `<div class="d95-toolbar" role="group" aria-label="...">` above the content, `.d95-status` below it.

## A long page

```html
<html lang="en" class="d95">
<body class="d95-page">
  <a class="d95-skip" href="#main">Skip to the text</a>
  <main class="d95-sheet" id="main">
    <section class="d95-window d95-wide" id="about">
      <h2><img src="icons/user-16.png" alt="">About</h2>
      <div class="d95-body d95-read"> text </div>
    </section>
  </main>
  <nav class="d95-taskbar" aria-label="Sections">
    <div class="d95-tasks"><a href="#about"><img src="icons/user-16.png" alt=""><span>About</span></a></div>
    <div class="d95-tray"><a href="pl.html" hreflang="pl" lang="pl" aria-label="PL, polski">PL</a><span class="d95-clock"></span></div>
  </nav>
</body>
```

- `.d95-sheet` is a grid with two columns, one below 820 pixels. `--d95-columns: 3` changes it, `.d95-wide` takes the whole row.
- The window that crosses a line in the upper third of the screen is the active one, at the very end of the page the last one: blue title, pressed button, `aria-current="true"`.
- `<nav class="d95-side" aria-label="Shortcuts"><ul class="d95-icons">...</ul></nav>` stands at the left edge of screens from 1340 pixels on. Narrower screens do not show it, so its links have to be somewhere else too.
- `data-buttons="minimize maximize"` is the usual pair, `data-buttons=""` leaves the title bar empty.
- What is missing in the HTML is made by the script: the taskbar, its buttons, the start menu. Without the script only what you wrote is there, so write the taskbar yourself.
- Write `<div class="d95-body">` yourself. Then nothing changes its place when the script arrives, the test allows a layout shift of less than 0.001. Give `width` and `height` to pictures and films for the same reason.
- `.d95-read` is for texts: 16 pixels, with the pixel letters 15, lines of at most `68ch`, that is about 85 letters.

## Taskbar and start menu

```html
<nav class="d95-taskbar">
  <ul class="d95-start" data-label="Start" data-side="my desktop" data-icon="icons/window-16.png">
    <li><a href="#one"><img src="icons/notepad.png" alt="">readme.txt</a></li>
    <li><button><img src="icons/folder.png" alt="">More</button> <ul> <li><a href="https://example.com">A link</a></li> </ul></li>
    <li><hr></li>
    <li><button id="off">Close everything</button></li>
  </ul>
  <div class="d95-tray"><span class="d95-clock"></span></div>
</nav>
```

`data-side` is the text on the strip at the left. In a menu a `<button>` does what your own `click` listener does, a link goes where it leads.

## Menus

`<ul class="d95-menubar" aria-label="Main">` with `<li><button>File</button><ul>...</ul></li>`, as deep as you like.

| In an item | |
|---|---|
| `disabled` | grey, can be reached and read, does nothing |
| `data-check="on"` or `"off"` | a check mark that the click changes, `aria-checked` says how it is now |
| `data-check` and `data-group="size"` | one of many: the others of the group lose their mark |
| `<li><hr></li>` | a line between items |

## Fields and small parts

`button`, `input`, `select`, `textarea`, `fieldset`, `progress` and `hr` need no class.

| Class | |
|---|---|
| `d95-default` | the main button, with a black frame. In a question of the script it has the focus, so Enter presses it |
| `d95-button` | a link that looks like a button |
| `d95-paper` | white, sunken, for texts and lists |
| `d95-screen` | black with green letters |
| `d95-row`, `d95-stack`, `d95-end` | things side by side, one under another, at the right end |
| `d95-table` | a table with raised headings |
| `d95-tree` | nested lists with `<details>`, no script needed |
| `d95-picture` | a sunken frame around one `<img>` or `<video>` |
| `d95-say` | only for screen readers |

## Tabs and lists

`<div class="d95-tabs" data-label="Settings">` with `<div data-tab="General">`. `data-selected` on the page that is shown first.

`<ul class="d95-list" data-label="Cities">` with `<li data-value="lub">Lublin</li>`. The list sends `change` after every choice and `d95:pick` after
Enter or a double click, `list.dataset.value` is the value or the text.

## Films and photos

```html
<figure class="d95-player">
  <video src="film.mp4" poster="film.webp" width="960" height="540" controls playsinline muted loop preload="none" data-silent data-autoplay aria-label="What is seen"></video>
  <figcaption>...</figcaption>
</figure>
```

Leave `controls` in, it is there for visitors without JavaScript. `data-autoplay` plays only while the film is on the screen, and does not begin by itself
when the system asks for less motion. `data-silent` leaves out the button for the sound.

`<ul class="d95-photos" data-label="Title">` with links to large pictures around small ones. `data-text` on the link is a longer caption, otherwise it is the `alt` text.

## Script

| `Desktop95.` | |
|---|---|
| `open("id")` | shows a window, on a long page it goes to the section |
| `open({ id, title, icon, body, x, y, w, h, fixed })` | makes a window on the desktop, `body` is a text or an element. A text is never read as HTML |
| `dialog({ title, text, icon, buttons })` | a promise with the text of the button, or `null` after Escape. Icons: `info`, `question`, `warning`, `error` |
| `scheme("night")` | colours, `scheme("")` follows the system again |
| `upgrade(node)` | for parts that you add later |
| `desks`, `pages` | the desktops and long pages, `desks[0].wins` are the windows |
| `words` | the names of the buttons, see below |

A window has `open()`, `close()`, `minimize()`, `maximize()`, `place({ x, y, w, h })`, `title`, `state` and `node`. `open` gives it back, the events have it in `event.detail`.

| Event, on the window and all above it | |
|---|---|
| `d95:open`, `d95:minimize`, `d95:focus` | after it happened |
| `d95:close` | before it happens, `preventDefault()` keeps the window |
| `d95:maximize`, `d95:restore` | only on a long page |
| `d95:ready`, on `document` | everything is in its place |

## Languages

The names of the buttons follow the nearest `lang` attribute. English and Polish are inside. One more, in a script with `defer` after `desktop95.js`:

```js
Desktop95.words.de = { ...Desktop95.words.en, close: "Schließen", minimize: "Minimieren", maximize: "Maximieren" };
```

## Colours and sizes

`data-scheme` on the element with `class="d95"`: `classic`, `forest`, `plum`, `sand`, `night`. Without it the page follows the system.
Own colours are variables on the same element, `node tools/contrast.mjs` checks them when they stand in the style sheet:

| Variable | |
|---|---|
| `--d95-desk`, `--d95-desk-ink` | the desktop and the names on it |
| `--d95-face`, `--d95-ink`, `--d95-dim` | windows and buttons, text, secondary text |
| `--d95-hilight`, `--d95-light`, `--d95-shadow`, `--d95-dark` | the four lines of an edge |
| `--d95-title`, `--d95-title-ink`, `--d95-idle`, `--d95-idle-ink` | titles of the active window and of the others |
| `--d95-paper`, `--d95-paper-ink`, `--d95-link`, `--d95-mark`, `--d95-mark-ink` | white areas, links, chosen lines |
| `--d95-font`, `--d95-mono`, `--d95-head`, `--d95-read`, `--d95-sub` | letters |
| `--d95-bar`, `--d95-cap`, `--d95-row`, `--d95-task` | heights of the title bar, its buttons, a line of a menu, a button of the taskbar |

`data-size="large"` on the same element gives everybody the larger targets that fingers get.

`--d95-zoom` enlarges everything. Lines stay sharp when one pixel of the desktop is a whole number of real ones:

| Screen | Sharp values |
|---|---|
| ordinary, 1 real pixel for a CSS pixel | 1, 2 |
| most laptops with a fine screen, 2 | 1, 1.5, 2 |
| most phones, 3 | 1, 1.33334, 1.66667, 2 |

On phones the style sheet chooses the value itself. In a narrow window on an ordinary screen it stays 1.
