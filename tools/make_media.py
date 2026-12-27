"""The film and the photos of the demo: chrome balls over a chessboard, the picture that every ray tracer of 1995 drew first.

python tools/make_media.py photos            demo/media/*.webp, large and small
python tools/make_media.py film FROM TO DIR  frames FROM to TO of the film as PNG files into DIR
python tools/make_media.py join DIR          demo/media/spheres.mp4 and its poster from the frames in DIR

Everything is computed here with numpy, nothing is taken from anybody. Needs numpy, Pillow and ffmpeg.
"""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parents[1] / "demo" / "media"
FRAMES, FPS, SIZE = 192, 24, (960, 540)
# centre x, y, z, radius, colour, share of the mirror
BALLS = [
    ((0.0, 1.0, 0.0), 1.0, (0.92, 0.94, 0.98), 0.86),
    ((2.1, 0.62, 0.9), 0.62, (0.86, 0.10, 0.10), 0.28),
    ((-1.7, 0.5, 1.5), 0.5, (0.98, 0.78, 0.12), 0.28),
    ((-1.4, 0.72, -1.7), 0.72, (0.07, 0.42, 0.78), 0.32),
    ((1.0, 0.36, 2.3), 0.36, (0.10, 0.62, 0.34), 0.28),
    ((0.9, 0.5, -2.4), 0.5, (0.72, 0.36, 0.80), 0.30),
]
MOODS = {  # horizon, zenith, sun, direction of the sun, light and dark squares
    "noon": ((0.80, 0.90, 0.98), (0.16, 0.38, 0.78), (1.0, 0.97, 0.90), (0.5, 0.75, 0.42), (0.94, 0.94, 0.92), (0.10, 0.12, 0.16)),
    "evening": ((1.0, 0.62, 0.34), (0.24, 0.16, 0.42), (1.0, 0.70, 0.42), (-0.72, 0.30, 0.55), (0.95, 0.86, 0.74), (0.34, 0.10, 0.14)),
    "night": ((0.10, 0.16, 0.34), (0.01, 0.02, 0.08), (0.62, 0.74, 1.0), (0.35, 0.62, -0.6), (0.60, 0.68, 0.84), (0.03, 0.05, 0.12)),
    "teal": ((0.72, 0.94, 0.90), (0.0, 0.42, 0.44), (1.0, 1.0, 0.95), (0.2, 0.85, 0.5), (0.96, 0.96, 0.94), (0.0, 0.36, 0.38)),
}


def unit(v: np.ndarray) -> np.ndarray:
    return v / np.linalg.norm(v, axis=-1, keepdims=True)


def nearest(o: np.ndarray, d: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """Distance and number of the first ball on every ray, -1 when there is none."""
    best, which = np.full(len(d), np.inf, np.float32), np.full(len(d), -1)
    for i, (c, r, _, _) in enumerate(BALLS):
        oc = o - np.array(c, np.float32)
        b = (oc * d).sum(-1)
        h = b * b - ((oc * oc).sum(-1) - r * r)
        t = -b - np.sqrt(np.maximum(h, 0))
        hit = (h > 0) & (t > 1e-3) & (t < best)
        best[hit], which[hit] = t[hit], i
    return best, which


def trace(o: np.ndarray, d: np.ndarray, mood: tuple, depth: int = 3) -> np.ndarray:
    horizon, zenith, sun, at, light, dark = (np.array(x, np.float32) for x in mood)
    at = unit(at)
    up = np.clip(d[:, 1:2], 0, 1) ** 0.55
    colour = horizon * (1 - up) + zenith * up + sun * (np.clip(d @ at, 0, 1)[:, None] ** 900) * 1.5
    t, which = nearest(o, d)
    down = d[:, 1] < -1e-4
    floor = np.where(down, -o[:, 1] / np.where(down, d[:, 1], -1), np.inf)
    on_floor = down & (floor < t)

    k = np.flatnonzero(on_floor)
    if len(k):
        p = o[k] + d[k] * floor[k, None]
        size = floor[k] * 0.0016 / np.maximum(-d[k, 1], 0.05)  # soft edges of the squares far away, so that the film does not flicker
        edge = [np.clip((0.5 - np.abs((p[:, a] / 2) % 1 - 0.5)) * 2 / np.maximum(size, 1e-3), 0, 1) * np.where((p[:, a] // 2) % 2 == 0, 1, -1) for a in (0, 2)]
        share = (edge[0] * edge[1] + 1)[:, None] / 2
        base = light * share + dark * (1 - share)
        shade = np.isfinite(nearest(p + at * 1e-3, np.broadcast_to(at, p.shape))[0])
        lit = base * (0.32 + 0.78 * at[1] * np.where(shade, 0.16, 1)[:, None] * sun)
        far = np.clip(floor[k] / 34, 0, 1)[:, None] ** 1.5
        colour[k] = lit * (1 - far) + horizon * far

    k = np.flatnonzero(~on_floor & (which >= 0))
    if len(k):
        p = o[k] + d[k] * t[k, None]
        ball = which[k]
        n = (p - np.array([b[0] for b in BALLS], np.float32)[ball]) / np.array([b[1] for b in BALLS], np.float32)[ball, None]
        base, mirror = np.array([b[2] for b in BALLS], np.float32)[ball], np.array([b[3] for b in BALLS], np.float32)[ball, None]
        shade = np.isfinite(nearest(p + n * 2e-3, np.broadcast_to(at, p.shape))[0])
        glow = np.clip(n @ at, 0, 1)[:, None] * np.where(shade, 0.12, 1)[:, None]
        r = d[k] - 2 * (d[k] * n).sum(-1, keepdims=True) * n
        spot = np.clip(r @ at, 0, 1)[:, None] ** 90 * ~shade[:, None]
        own = base * (0.24 + 0.86 * glow * sun) + spot * sun * 0.9
        edge = mirror + (1 - mirror) * np.clip(1 + (d[k] * n).sum(-1, keepdims=True), 0, 1) ** 4 * 0.8
        colour[k] = own * (1 - edge) + (trace(p + n * 2e-3, r, mood, depth - 1) if depth else horizon) * edge + spot * sun * 0.5
    return colour


def draw(size: tuple[int, int], angle: float, height: float, away: float, mood: str, wide: float = 0.62) -> Image.Image:
    """One picture. angle: place of the camera on its circle. One ray for a pixel, and eight more where the picture has an edge."""
    w, h = size
    eye = np.array([np.sin(angle) * away, height, np.cos(angle) * away], np.float32)
    ahead = unit(np.array([0, 0.62, 0], np.float32) - eye)
    right = unit(np.cross(ahead, [0, 1, 0])).astype(np.float32)
    top = np.cross(right, ahead).astype(np.float32)

    def rays(x: np.ndarray, y: np.ndarray) -> np.ndarray:
        d = unit(ahead + (x / w * 2 - 1)[:, None] * right * wide + (1 - y / h * 2)[:, None] * top * wide * h / w).astype(np.float32)
        parts = np.array_split(d, max(1, len(d) // 200_000))
        return np.clip(np.concatenate([trace(np.broadcast_to(eye, q.shape).astype(np.float32), q, MOODS[mood]) for q in parts]), 0, 1)

    y, x = (a.ravel().astype(np.float32) for a in np.mgrid[0:h, 0:w])
    im = rays(x + 0.5, y + 0.5).reshape(h, w, 3)
    step = np.zeros((h, w), np.float32)
    for axis in (0, 1):
        diff = np.abs(np.diff(im, axis=axis)).max(-1)
        low, high = (np.s_[:-1], np.s_[1:]) if axis == 0 else (np.s_[:, :-1], np.s_[:, 1:])
        step[low], step[high] = np.maximum(step[low], diff), np.maximum(step[high], diff)
    edge = np.flatnonzero(step.ravel() > 0.035)
    places = [(a, b) for a in (1 / 6, 1 / 2, 5 / 6) for b in (1 / 6, 1 / 2, 5 / 6) if (a, b) != (1 / 2, 1 / 2)]
    more = sum(rays(x[edge] + a, y[edge] + b) for a, b in places)
    im = im.reshape(-1, 3)
    im[edge] = (im[edge] + more) / 9
    return Image.fromarray((im.reshape(h, w, 3) ** (1 / 1.25) * 255 + 0.5).astype(np.uint8))


def photos() -> None:
    views = {"noon": (0.55, 1.9, 7.0), "evening": (5.0, 1.35, 6.6), "night": (4.0, 2.3, 7.2), "teal": (5.35, 3.6, 7.6)}
    for name, (angle, height, away) in views.items():
        im = draw((1280, 960), angle, height, away, name)
        im.save(OUT / f"{name}.webp", quality=86, method=6)
        im.resize((400, 300), Image.LANCZOS).save(OUT / f"{name}-small.webp", quality=84, method=6)
        print(name, (OUT / f"{name}.webp").stat().st_size, "bytes", flush=True)


def film(first: int, last: int, folder: Path) -> None:
    folder.mkdir(parents=True, exist_ok=True)
    for i in range(first, last):
        a = 2 * np.pi * i / FRAMES
        path = folder / f"{i:04d}.png"
        if not path.exists():
            draw(SIZE, 0.55 + a, 1.9 + 0.55 * np.sin(a), 6.6 + 0.7 * np.cos(2 * a), "noon").save(path)
    print("frames", first, "to", last, flush=True)


def join(folder: Path) -> None:
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", str(folder / "%04d.png"), "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264",
                    "-preset", "slow", "-crf", "25", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", "-map_metadata", "-1", str(OUT / "spheres.mp4")], check=True)  # fmt: skip
    Image.open(folder / "0000.png").save(OUT / "spheres.webp", quality=84, method=6)
    print("film", (OUT / "spheres.mp4").stat().st_size, "bytes")


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    if sys.argv[1:2] == ["photos"]:
        photos()
    elif sys.argv[1:2] == ["film"]:
        film(int(sys.argv[2]), int(sys.argv[3]), Path(sys.argv[4]))
    elif sys.argv[1:2] == ["join"]:
        join(Path(sys.argv[2]))
    else:
        sys.exit(__doc__)
