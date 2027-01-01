"""Pixel letters for desktop95-pixel.css.

python tools/make_fonts.py FOLDER_WITH_LIBERATION_FONTS     writes fonts/*.woff2

A browser cannot switch the smoothing of letters off. So every letter of Liberation Sans and Mono is drawn here as a
picture of black and white pixels in one size and written back as an outline made of squares. In exactly this size
one square is one pixel of the desktop. Liberation is under the SIL Open Font License, the fonts made from it have
other names and the same licence. Needs fontTools, brotli and Pillow.
"""

from __future__ import annotations

import sys
from pathlib import Path

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import newTable
from fontTools.ttLib.tables.ttProgram import Program
from PIL import ImageFont

OUT = Path(__file__).resolve().parents[1] / "fonts"
FACES = [
    ("Okna Sans", "Regular", "LiberationSans-Regular.ttf", 12),
    ("Okna Sans", "Bold", "LiberationSans-Bold.ttf", 12),
    ("Okna Mono", "Regular", "LiberationMono-Regular.ttf", 12),
    ("Okna Read", "Regular", "LiberationSans-Regular.ttf", 15),
    ("Okna Read", "Bold", "LiberationSans-Bold.ttf", 15),
    ("Okna Head", "Bold", "LiberationSans-Bold.ttf", 22),
]
UNIT = 64  # units of the font for one pixel
SIGNS = [0x2018, 0x2019, 0x201C, 0x201D, 0x201E, 0x2026, 0x20AC, 0x2122, 0x2126, *range(0x2190, 0x2194), 0x2212, 0x2248, 0x2260, 0x2264, 0x2265]
LETTERS = [*range(0x20, 0x7F), *range(0xA0, 0x180), *range(0x400, 0x460), 0x490, 0x491, *SIGNS]  # Latin with all of Central Europe, Cyrillic


def outline(rows: list[list[bool]], left: int, top: int):
    """Rectangles: runs of black pixels, joined downwards while the same run repeats."""
    pen, done = TTGlyphPen(None), set()
    for y, row in enumerate(rows):
        x = 0
        while x < len(row):
            if not row[x]:
                x += 1
                continue
            end = x
            while end < len(row) and row[end]:
                end += 1
            if (x, end, y) not in done:
                low = y
                while low < len(rows) and all(rows[low][x:end]) and not (x and rows[low][x - 1]) and not (end < len(row) and rows[low][end]):
                    done.add((x, end, low))
                    low += 1
                a, b, c, d = (x + left) * UNIT, (end + left) * UNIT, -(y + top) * UNIT, -(low + top) * UNIT
                pen.moveTo((a, d))
                for point in ((a, c), (b, c), (b, d)):
                    pen.lineTo(point)
                pen.closePath()
            x = end
    return pen.glyph()


def build(source: Path, family: str, style: str, file: str, size: int) -> None:
    font = ImageFont.truetype(str(source / file), size, layout_engine=ImageFont.Layout.BASIC)
    names, glyphs, metrics = {}, {".notdef": TTGlyphPen(None).glyph()}, {".notdef": (size * UNIT // 2, 0)}
    unknown = bytes(font.getmask2("\uffff", mode="1", anchor="ls")[0])
    for code in LETTERS:
        mask, (left, top) = font.getmask2(chr(code), mode="1", anchor="ls")
        if code > 0x7F and bytes(mask) == unknown:
            continue
        w, h = mask.size
        rows = [[bool(mask.getpixel((x, y))) for x in range(w)] for y in range(h)]
        ink = [x for x in range(w) if any(row[x] for row in rows)]
        name, wide = f"u{code:04X}", round(font.getlength(chr(code)))
        # FreeType rounds some letters to one side, "w" and "j" by a whole pixel: "partswith". The free space is shared evenly again.
        if ink:
            before, after = left + ink[0], wide - left - ink[-1] - 1
            left += int((after - before) / 2)
        names[code] = name
        glyphs[name] = outline(rows, left, top)
        metrics[name] = (wide * UNIT, 0)
    fb = FontBuilder(size * UNIT, isTTF=True)
    fb.setupGlyphOrder(list(glyphs))
    fb.setupCharacterMap(names)
    fb.setupGlyf(glyphs)
    table = fb.font["glyf"]
    fb.setupHorizontalMetrics({n: (step, table[n].xMin if table[n].numberOfContours else 0) for n, (step, _) in metrics.items()})
    up, down = font.getmetrics()
    fb.setupHorizontalHeader(ascent=up * UNIT, descent=-down * UNIT)
    short = f"{family}-{style}{size}".replace(" ", "")
    fb.setupNameTable({"familyName": f"{family} {size}", "styleName": style, "psName": short, "licenseDescription": "SIL Open Font License 1.1, made from the Liberation fonts"})
    weight = 700 if style == "Bold" else 400
    fb.setupOS2(sTypoAscender=up * UNIT, sTypoDescender=-down * UNIT, usWinAscent=up * UNIT, usWinDescent=down * UNIT, usWeightClass=weight)
    fb.setupPost()
    # FreeType (Linux) changes the widths of letters in a font without instructions, to make them sharper. These are sharp already.
    # A program of more than 7 bytes that does nothing (push 0, pop, four times) tells it to leave them alone. Where a browser
    # obeys text-rendering: geometricPrecision it is not needed.
    fb.font["prep"] = newTable("prep")
    fb.font["prep"].program = Program()
    fb.font["prep"].program.fromBytecode([0xB0, 0x00, 0x21] * 4)
    fb.font["maxp"].maxStackElements = 1
    fb.font.flavor = "woff2"
    path = OUT / f"{short}.woff2"
    fb.save(path)
    print(f"{path.name}: {len(names)} letters, {path.stat().st_size} bytes")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    OUT.mkdir(exist_ok=True)
    for face in FACES:
        build(Path(sys.argv[1]), *face)
