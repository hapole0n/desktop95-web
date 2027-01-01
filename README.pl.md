[English](README.md) | **Polski**

# desktop95-web

<picture>
  <source srcset="docs/assets/banner.avif" type="image/avif">
  <img src="docs/assets/banner.webp" width="840" alt="Strona demonstracyjna przy pracy: skrót otwiera okno z filmem, okno daje się przesunąć, menu Start otwiera okno z przyciskami i polami obok ich kodu HTML, potem zmieniają się kolory całego pulpitu">
</picture>

[![CI](https://github.com/hapole0n/desktop95-web/actions/workflows/ci.yml/badge.svg)](https://github.com/hapole0n/desktop95-web/actions/workflows/ci.yml)
[![Licencja: MIT](https://img.shields.io/badge/licencja-MIT-000080)](LICENSE)
[![Bez zależności](https://img.shields.io/badge/zale%C5%BCno%C5%9Bci-0-008080)](package.json)

desktop95-web robi ze zwykłego HTML-a pulpit z 1995 roku: okna, które można przesuwać, pasek zadań, menu, pola, filmy i zdjęcia.
Składa się z **jednego pliku CSS i jednego pliku JavaScript**, po spakowaniu mają 10 KB i 18 KB. Nie potrzebuje frameworka ani kompilacji.
Film powyżej pokazuje stronę demonstracyjną z tego repozytorium, [index.html](index.html). Można ją [wypróbować w przeglądarce](https://hapole0n.github.io/desktop95-web/).

## Okno w minutę

```bash
mkdir my-desktop && cd my-desktop
for f in hello.html desktop95.css desktop95.js; do
  curl -fsSO https://raw.githubusercontent.com/hapole0n/desktop95-web/main/$f
done
```

Plik `hello.html` otwiera się podwójnym kliknięciem, serwer nie jest potrzebny. To cała strona:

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

Pierwszy nagłówek sekcji jest tytułem okna, a `href="#hello"` je otwiera. Obietnicę z tytułu sprawdza [test](tests/first-window.spec.mjs): kopiuje
te trzy pliki do pustego folderu, otwiera stronę bez serwera, przesuwa okno, zamyka je i otwiera ponownie. Porównuje też kod powyżej z plikiem.

## Dwa tryby

**Pulpit**, `<body class="d95-desktop">`. Okna leżą na nim i dają się przesuwać. Na telefonie każde okno zajmuje cały ekran, widać jedno naraz.

**Długa strona**, `<body class="d95-page">`. Przewija się jak każda inna, każde okno jest sekcją, a pasek zadań jest menu.
Okno można zwinąć do samego tytułu albo powiększyć na cały ekran. Bez JavaScriptu strona jest kompletna i menu nadal działa.

<picture>
  <source srcset="docs/assets/page.avif" type="image/avif">
  <img src="docs/assets/page.webp" width="840" alt="Długa strona się przewija, tytuł okna w górnej części ekranu robi się niebieski, a jego przycisk na pasku zadań jest wciśnięty. Okno z filmem zajmuje cały ekran i wraca, zdjęcie otwiera się w oknie">
</picture>

Strona z filmu to [examples/page.html](examples/page.html), jej polska wersja nazywa się [page.pl.html](examples/page.pl.html). Kule liczy
[90 wierszy JavaScriptu](demo/balls.mjs). Portfolio w niecałych 40 wierszach: [examples/portfolio.html](examples/portfolio.html).

## Części

| | |
|---|---|
| ![Przyciski, pola wyboru, pola tekstowe, suwak i pasek postępu, po prawej ich HTML](docs/assets/controls.webp) | ![Okno z paskiem menu, otwartym menu ze znacznikami, paskiem narzędzi i paskiem stanu](docs/assets/menus.webp) |
| ![Lista drukarek, tabela i drzewo, po prawej ich HTML](docs/assets/lists.webp) | ![Karty, po prawej ich HTML](docs/assets/tabs.webp) |
| ![Sześć przycisków z małymi obrazkami zestawów kolorów](docs/assets/colours.webp) | ![Cztery zdjęcia chromowanych kul w zagłębionych ramkach, po prawej ich HTML](docs/assets/photos.webp) |

Przyciski, pola tekstowe, pola wyboru, suwaki i paski postępu to zwykłe elementy HTML bez żadnej klasy. Reszta ma klasę albo atrybut:

| HTML | Co z tego powstaje |
|---|---|
| `<section class="d95-window" id="a"><h2>...</h2>` | okno, jego miejsce podają `data-x`, `data-y`, `data-w`, `data-h`, z `data-closed` jest na początku zamknięte, z `data-fixed` ma stały rozmiar |
| `<ul class="d95-icons"><li><a href="#a"><img ...>nazwa</a>` | skróty, link do dowolnej innej strony też działa |
| `<ul class="d95-menubar"><li><button>File</button><ul>...` | pasek menu z podmenu, `data-check="on"` daje znacznik, `data-group` pozwala wybrać jedno z kilku |
| `<nav class="d95-taskbar"><ul class="d95-start">...` | menu Start, `<div class="d95-tray">` to róg z zegarem |
| `<div class="d95-tabs"><div data-tab="Name">` | karty |
| `<ul class="d95-list" data-label="Cities">` | lista z jednym wyborem, wysyła `change`, wartość jest w `data-value` |
| `<figure class="d95-player"><video ...>` | film z własnymi przyciskami, z `data-autoplay` gra tylko wtedy, gdy go widać |
| `<ul class="d95-photos"><li><a href="large.jpg"><img ...>` | zdjęcia, które otwierają się w oknie |
| `data-tip="text"` | podpowiedź |
| `data-remember` na pulpicie | okna wracają tam, gdzie je zostawiono. Bez tego atrybutu nic nie jest zapisywane |
| `data-scheme="forest"` na `<html>` | kolory: `classic`, `forest`, `plum`, `sand`, `night`. Bez niego strona stosuje się do ciemnego trybu systemu |

```js
const answer = await Desktop95.dialog({ title: "Disk", text: "Print anyway?", icon: "warning", buttons: ["Print", "Cancel"] });
Desktop95.open({ id: "log", title: "log.txt", body: "made by a script", x: 200, y: 80, w: 300 });
document.addEventListener("d95:close", (e) => { if (notSaved) e.preventDefault(); });
```

Wszystkie klasy, atrybuty, zdarzenia i zmienne opisuje [docs/reference.md](docs/reference.md) (po angielsku). W projekcie z bundlerem: `npm install github:hapole0n/desktop95-web`,
potem `import { open, dialog } from "desktop95-web"` i `import "desktop95-web/desktop95.css"`.

## Bez myszy

<picture>
  <source srcset="docs/assets/keyboard.avif" type="image/avif">
  <img src="docs/assets/keyboard.webp" width="840" alt="Same klawisze, naciśnięty widać na rysunku klawisza: strzałki chodzą po skrótach, Enter otwiera okno, menu okna je przesuwa, strzałki chodzą po pasku menu, F6 zmienia okno">
</picture>

| Gdzie | Klawisze |
|---|---|
| na pulpicie | F6: następne okno, Shift+F6: poprzednie |
| skróty, menu, listy | strzałki albo pierwsza litera nazwy |
| obrazek w pasku tytułu | Enter otwiera menu okna, Przenieś i Rozmiar działają ze strzałkami |
| menu, karty | strzałki, Home, End, w menu także Escape |
| zdjęcia | strzałka w lewo i w prawo, Escape zamyka |

Na długiej stronie F6 należy do przeglądarki, a do sekcji prowadzi pasek zadań.

Dla czytnika ekranu okno jest regionem z nazwą, a jego przyciski mówią na przykład „Zamknij hello.txt”. Po zamknięciu czytnik dostaje
komunikat „hello.txt zamknięte”, a fokus wraca do skrótu, który otworzył okno. Klawisz Tab nie dochodzi do tego, co leży za oknem na cały ekran.
Kto może wskazywać, ale nie może przeciągać, wybiera w menu okna Przenieś, a okno idzie za wskaźnikiem do następnego kliknięcia.

Najniższy kontrast tekstu wynosi 4,59 do 1 (linki w oknie, zestaw forest), a potrzeba 4,5. Tytuł nieaktywnego okna miał w 1995 roku 2,2 do 1, jasnoszary na
szarym, dlatego tutaj jest biały na ciemniejszym tle. Tabelę liczy w przeglądarce strona [demo/accessibility.html](demo/accessibility.html).

## Na telefonie

| | | |
|---|---|---|
| ![Długa strona przy szerokości 390 pikseli](docs/assets/phone-page.webp) | ![Jej menu Start ze wszystkimi sekcjami](docs/assets/phone-start.webp) | ![Okno z przyciskami i polami](docs/assets/phone-controls.webp) |

Jeden piksel z 1995 roku musi zająć całkowitą liczbę prawdziwych pikseli, inaczej linie i ikony są nierówne. Dlatego arkusz stylów dobiera powiększenie
do ekranu, od 1,33 do 1,6 raza: 1,33 na ekranie z trzema prawdziwymi pikselami na piksel CSS, 1,5 na ekranie z dwoma. Test sprawdza dziesięć rodzajów
ekranów. Na telefonie trzymanym pionowo przyciski, pola, menu, karty, listy i skróty mają co najmniej 24 piksele wysokości i szerokości, co mierzy osobny
test. Na telefonie trzymanym poziomo i na tablecie najmniejsze przyciski mają 24 x 22 piksele. Linki w tekście i w tabeli są niższe, mają od 17 do 19 pikseli.

## Jak dokładny jest ten wygląd

Wypukła krawędź ma dwie linie światła i dwie cienia. Okna i przyciski wydają się takie same, ale jasne linie stoją w innej kolejności: okno zaczyna się
od jasnoszarej, a po niej idzie biała, w przycisku jest odwrotnie. Wciśnięty przycisk w oknie nie ma światła wcale, tylko czarną i szarą linię,
a małe przyciski w pasku tytułu się zapadają. Ramka okna, które zmienia rozmiar, ma 4 piksele, ramka okna z pytaniem 3. Znacznik w polu wyboru to wielokąt o 28
wierzchołkach na siatce 7 x 7 pikseli, pole jednokrotnego wyboru tworzą trzy krążki wycięte piksel po pikselu, a przycisk listy rozwijanej dziewięć pól, każde w jednym
kolorze, jedno na drugim. W arkuszu stylów nie ma obrazków, dlatego te części przyjmują kolory zestawu.

Celowe różnice: litery mają 12 pikseli zamiast 11, długie teksty 15 albo 16, tytuły nie są jasnoszare, a do tego doszedł ciemny zestaw kolorów.

**Pikselowe litery.** Przeglądarka wygładza litery, a standardowy CSS nie ma na to przełącznika (`-webkit-font-smoothing` działa tylko w macOS). Plik
`desktop95-pixel.css` (opcjonalny, ładowany po `desktop95.css`) dodaje czcionki zbudowane z kwadratów, jeden kwadrat na jeden piksel. Na początku odstępy
były nierówne: „partswith”, „everywindow”. Były dwie przyczyny. FreeType, który rysuje litery do czcionki, stawia „w” i „j” o cały piksel za daleko w lewo.
Poza tym Chromium na Linuksie zaokrągla szerokość każdej litery do całych pikseli CSS, co zawodzi, gdy strona jest powiększona: na ekranach telefonów
wiersz o długości 330 pikseli miał od 322 do 347. Teraz każda litera stoi na środku swojej szerokości, a `text-rendering: geometricPrecision` daje 330 na
wszystkich sześciu zmierzonych ekranach, w najgorszym przypadku 329,6. Czcionki powstają z czcionek Liberation w [tools/make_fonts.py](tools/make_fonts.py).
Mają 435 znaków: alfabet łaciński z literami polskimi, czeskimi, węgierskimi i tureckimi oraz cyrylicę, od ukraińskiej po serbską.
Gdzie system wygładza litery w kolorach ekranu LCD, jak domyślnie Windows, mają one cienkie kolorowe krawędzie.

## Rozmiar i szybkość

| Plik | Po spakowaniu (gzip) | Bez pakowania |
|---|---:|---:|
| `desktop95.css` | 9,9 KB | 43,5 KB |
| `desktop95.js` z komentarzami | 17,6 KB | 55,2 KB |
| pikselowe litery, opcjonalnie | | 41,4 KB w 6 plikach |

| Okna na stronie | Pulpit | Długa strona |
|---|---:|---:|
| 1 | 4,2 ms | |
| 10 | 13,6 ms | 4,8 ms |
| 50 | 70 ms | 13,3 ms |

Czas od chwili, gdy HTML jest gotowy, do chwili, gdy działa każde okno, mediana z 21 wczytań, Chromium 161 na dwóch rdzeniach procesora w spokojnej chwili.
Gdy te same rdzenie były zajęte innymi programami, trwało to mniej więcej dwa razy dłużej. Rozmiary, czasy, kontrast i długości tego wiersza są w
[results.json](results.json), a `node tools/measure.mjs` mierzy je od nowa. CI kończy się błędem, gdy plik przekroczy swój limit.

## Co poszło nie tak i co zmieniłem

| Błąd | Jak się pokazał | Teraz |
|---|---|---|
| plan zakładał moduł ES | strona otwarta podwójnym kliknięciem zostaje pusta, bo przeglądarki nie ładują modułów z folderu | zwykły skrypt, a do `import` jest `desktop95.mjs` |
| menu Start leżało pod oknem | tylko na telefonie, gdzie okno zajmuje cały ekran | okna mają własny stos, test otwiera menu nad oknem na cały ekran |
| drugie kliknięcie Start otwierało menu od nowa | fokus opuszcza menu, zanim przyjdzie kliknięcie, więc menu było już zamknięte | przycisk pamięta, czy menu było otwarte w chwili naciśnięcia |
| każde pytanie przyciemniało pulpit wzorem z kropek | nie dało się czytać okien leżących pod spodem | nic się nie przyciemnia, tak jak w 1995 roku, a kliknięcie obok pytania sprawia, że mruga jego tytuł |
| podmenu rozwijały się wewnątrz menu Start | testy pytały, czy je widać, a nie gdzie, wyszło to dopiero na filmie z tej strony | otwierają się obok menu, test mierzy ich położenie |
| długa strona lekko przesuwała się po wczytaniu skryptu | test przesunięcia układu zmierzył 0,0016: przyciski pod filmem, przycisk Start, zegar | arkusz stylów trzyma dla nich wolne miejsce, test dopuszcza mniej niż 0,001 |
| obrazy testowe w skali 2x nie miały więcej pikseli niż w skali 1x | dziewięć z jedenastu par było co do bajta tym samym plikiem: Playwright domyślnie zapisuje jeden piksel na piksel CSS | obrazy zachowują prawdziwe piksele ekranu, 2x dla pulpitu, 3x dla telefonu |
| trzy obrazy wzorcowe zgadzały się tutaj, a na GitHubie nie | tamten system wygładza litery w kolorach ekranu LCD | testy wyłączają to opcją `--disable-lcd-text` |
| w trybie wysokiego kontrastu znikały pasek postępu, paski przewijania i znaczniki w menu | system usuwa cienie i tła, a te części nie miały nic innego. Reguła dla znaczników istniała, ale nigdy nie działała, bo `:is()` nie przyjmuje `::before` | znaczniki i pasek postępu mają kolory systemu, paski przewijania rysuje przeglądarka, sprawdzają to dwa testy |
| na końcu długiej strony niebieski bywał tytuł niewłaściwego okna | jeden test nie przeszedł w 17 z 60 uruchomień: dwa obiekty `IntersectionObserver` zgłaszają się w tej samej chwili, a przeglądarka nie gwarantuje kolejności | każdy zapisuje tylko to, co sam widzi, decyduje jedna wspólna funkcja, a test wymusza odwrotną kolejność |

## Inne zestawy

Są starsze zestawy, wymieniam je z pamięci. 98.css i XP.css to arkusze stylów: nadają wygląd zwykłemu HTML-owi, a działanie okien i menu zostawiają autorowi
strony. os-gui to biblioteka JavaScript z menu i oknami. Tutaj obie części są w jednym zestawie, jest tryb dla długich stron i dla telefonów, a testy sprawdzają
klawiaturę i to, co dostaje czytnik ekranu.

## Uruchomienie

```bash
git clone https://github.com/hapole0n/desktop95-web
cd desktop95-web
npm ci
npx playwright install chromium
npm test                      # limit rozmiaru, potem testy w Chromium (108)
node tests/firefox.mjs        # krótki test w Firefoksie, potrzebuje programu geckodriver
node tools/serve.mjs          # wypisuje adres dema, podwójne kliknięcie index.html też działa
```

Klatki filmów z tej strony robi `node tools/film.mjs shoot banner FOLDER` (tak samo `page` i `keyboard`), a `encode` składa z nich AVIF, WebP i MP4, do czego
potrzebne są ffmpeg i img2webp. Program przesuwa zegar strony o 1/25 sekundy i robi zdjęcie, klatka po klatce, dlatego wolny komputer daje taki sam film jak szybki.

```text
desktop95.css          wygląd              desktop95-pixel.css, fonts/   pikselowe litery, opcjonalnie
desktop95.js           działanie           desktop95.mjs                 to samo dla import
hello.html             pierwsze okno       index.html, demo/             każda część z kodem
examples/              portfolio, strona   icons/                        30 ikon, 32 x 32 i 16 x 16
tests/                 Playwright, axe     tools/                        rozmiar, kontrast, filmy, czcionki
docs/reference.md      wszystkie klasy, atrybuty i zdarzenia
```

## Ograniczenia

- Testowane w Chromium, w Firefoksie 162 tylko [krótkim testem](tests/firefox.mjs). Safari nie było testowane wcale i nikt jeszcze nie słuchał tych stron prawdziwym czytnikiem ekranu: testy czytają drzewo dostępności i uruchamiają reguły axe.
- Arkusz stylów wymaga przeglądarek od 2024 roku, z powodu `zoom` i `:has()`.
- Pod myszą przyciski w pasku tytułu mają 16 x 14 pikseli, jak w 1995 roku. WCAG 2.2 chce 24. Na ekranie dotykowym same się powiększają, a `data-size="large"` powiększa je wszystkim.
- W Firefoksie paski przewijania mają właściwe kolory, ale nie mają strzałek, bo ta przeglądarka zna dla nich tylko dwa kolory.

Pomysły na później: gładkie litery o wysokości 17 pikseli na jasnej stronie z tymi samymi oknami i przyciskami, wybór kilku pozycji na liście,
zmiana rozmiaru przy lewej i górnej krawędzi, sortowanie tabeli, menu pod prawym przyciskiem.

## O repozytorium

Część mojego portfolio, grudzień 2026 i styczeń 2027. Moja [strona](https://hapole0n.github.io) jest takim samym pulpitem, a to repozytorium zawiera jej ogólną część, napisaną
od nowa w mniejszej wersji. Zobacz też [desktop95-films](https://github.com/hapole0n/desktop95-films): filmy z takim pulpitem do plików README.

Kod i ikony: licencja MIT. Pikselowe litery: [SIL Open Font License](fonts/OFL.txt). Filmy w pełnej jakości są w
[wydaniu](https://github.com/hapole0n/desktop95-web/releases/latest). Kontakt: mail@kropyva.com
