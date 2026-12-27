// Chrome balls over a chessboard: the picture that every ray tracer drew first. Plain JavaScript, no library.
// draw(width, height, view) gives the picture as red, green, blue bytes. tools/make_media.mjs makes the photos and the film of the demo with it.

/** Centre, radius, colour, share of the mirror. */
const BALLS = [
  { x: 0, y: 1, z: 0, r: 1, colour: [0.92, 0.94, 0.98], mirror: 0.86 },
  { x: 2.1, y: 0.62, z: 0.9, r: 0.62, colour: [0.86, 0.1, 0.1], mirror: 0.28 },
  { x: -1.7, y: 0.5, z: 1.5, r: 0.5, colour: [0.98, 0.78, 0.12], mirror: 0.28 },
  { x: -1.4, y: 0.72, z: -1.7, r: 0.72, colour: [0.07, 0.42, 0.78], mirror: 0.32 },
  { x: 1, y: 0.36, z: 2.3, r: 0.36, colour: [0.1, 0.62, 0.34], mirror: 0.28 },
  { x: 0.9, y: 0.5, z: -2.4, r: 0.5, colour: [0.72, 0.36, 0.8], mirror: 0.3 },
];

/** Colours of the sky at the horizon and above, of the sun, its direction, the two colours of the board. */
export const MOODS = {
  noon: { horizon: [0.8, 0.9, 0.98], zenith: [0.16, 0.38, 0.78], sun: [1, 0.97, 0.9], to: [0.5, 0.75, 0.42], light: [0.94, 0.94, 0.92], dark: [0.1, 0.12, 0.16] },
  evening: { horizon: [1, 0.62, 0.34], zenith: [0.24, 0.16, 0.42], sun: [1, 0.7, 0.42], to: [-0.72, 0.3, 0.55], light: [0.95, 0.86, 0.74], dark: [0.34, 0.1, 0.14] },
  night: { horizon: [0.1, 0.16, 0.34], zenith: [0.01, 0.02, 0.08], sun: [0.62, 0.74, 1], to: [0.35, 0.62, -0.6], light: [0.6, 0.68, 0.84], dark: [0.03, 0.05, 0.12] },
  teal: { horizon: [0.72, 0.94, 0.9], zenith: [0, 0.42, 0.44], sun: [1, 1, 0.95], to: [0.2, 0.85, 0.5], light: [0.96, 0.96, 0.94], dark: [0, 0.36, 0.38] },
};

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const n = Math.sqrt(dot(a, a)); return [a[0] / n, a[1] / n, a[2] / n]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const along = (o, d, t) => [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t];
const clip = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Distance to the first ball on a ray from o in direction d, Infinity when there is none. The ball itself is in `met`. */
let met = null;
function nearest(o, d) {
  let far = Infinity;
  met = null;
  for (const b of BALLS) {
    const x = o[0] - b.x, y = o[1] - b.y, z = o[2] - b.z;
    const p = x * d[0] + y * d[1] + z * d[2];
    const h = p * p - (x * x + y * y + z * z - b.r * b.r);
    if (h <= 0) continue; // the ray passes by
    const t = -p - Math.sqrt(h);
    if (t > 1e-3 && t < far) { far = t; met = b; }
  }
  return far;
}

/** The colour that comes back along a ray. */
function trace(o, d, mood, depth) {
  const far = nearest(o, d), ball = met, floor = d[1] < -1e-4 ? -o[1] / d[1] : Infinity;
  if (far < floor) return onBall(ball, along(o, d, far), d, mood, depth);
  if (floor < Infinity) return onFloor(along(o, d, floor), floor, -d[1], mood);
  const sun = dot(d, mood.to), shine = sun > 0.98 ? sun ** 900 * 1.5 : 0, c = mix(mood.horizon, mood.zenith, clip(d[1]) ** 0.55);
  return [c[0] + mood.sun[0] * shine, c[1] + mood.sun[1] * shine, c[2] + mood.sun[2] * shine];
}

function onBall(ball, p, d, mood, depth) {
  const n = [(p[0] - ball.x) / ball.r, (p[1] - ball.y) / ball.r, (p[2] - ball.z) / ball.r], against = dot(d, n), mirrored = along(d, n, -2 * against), out = along(p, n, 2e-3);
  const free = nearest(out, mood.to) === Infinity, glow = Math.max(0, dot(n, mood.to)) * (free ? 1 : 0.12), look = dot(mirrored, mood.to), spot = free && look > 0.9 ? look ** 90 : 0;
  const share = ball.mirror + (1 - ball.mirror) * clip(1 + against) ** 4 * 0.8; // a flat look at the edge mirrors more
  const seen = depth ? trace(out, mirrored, mood, depth - 1) : mood.horizon, c = [0, 0, 0];
  for (let i = 0; i < 3; i++) c[i] = (ball.colour[i] * (0.24 + 0.86 * glow * mood.sun[i]) + spot * mood.sun[i] * 0.9) * (1 - share) + seen[i] * share + spot * mood.sun[i] * 0.5;
  return c;
}

/** One coordinate on the board: 1 or -1, and between them near a line. */
const side = (v, soft) => { const cell = Math.floor(v / 2), part = v / 2 - cell; return clip((Math.min(part, 1 - part) * 2) / soft) * (cell % 2 === 0 ? 1 : -1); };

function onFloor(p, far, steep, mood) {
  const soft = Math.max((far * 0.0016) / Math.max(steep, 0.05), 1e-3); // squares far away get soft edges, or the film would flicker
  const c = mix(mood.dark, mood.light, (side(p[0], soft) * side(p[2], soft) + 1) / 2), sun = 0.78 * mood.to[1] * (nearest(p, mood.to) < Infinity ? 0.16 : 1);
  for (let i = 0; i < 3; i++) c[i] *= 0.32 + sun * mood.sun[i];
  return mix(c, mood.horizon, clip(far / 34) ** 1.5);
}

/** view: { mood, angle, height, away }, the place of the camera on its circle. One ray for a pixel, nine where the picture has an edge. */
export function draw(width, height, { mood: name, angle, height: up, away, wide = 0.62 }) {
  const mood = { ...MOODS[name], to: unit(MOODS[name].to) }, eye = [Math.sin(angle) * away, up, Math.cos(angle) * away];
  const ahead = unit([-eye[0], 0.62 - up, -eye[2]]), right = unit(cross(ahead, [0, 1, 0])), top = cross(right, ahead), high = (wide * height) / width;
  const ray = (x, y) => trace(eye, unit(along(along(ahead, right, ((x / width) * 2 - 1) * wide), top, (1 - (y / height) * 2) * high)), mood, 3);
  const im = new Float32Array(width * height * 3), edge = new Uint8Array(width * height), bytes = new Uint8Array(im.length);

  for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i += 3) { const c = ray(x + 0.5, y + 0.5); im[i] = clip(c[0]); im[i + 1] = clip(c[1]); im[i + 2] = clip(c[2]); }
  const differ = (a, b) => { for (let j = 0; j < 3; j++) if (Math.abs(im[a * 3 + j] - im[b * 3 + j]) > 0.035) { edge[a] = edge[b] = 1; return; } };
  for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i++) { if (x + 1 < width) differ(i, i + 1); if (y + 1 < height) differ(i, i + width); }

  for (let i = 0; i < edge.length; i++) {
    const sum = [im[i * 3], im[i * 3 + 1], im[i * 3 + 2]];
    if (edge[i]) for (let k = 0; k < 9; k++) if (k !== 4) { const c = ray((i % width) + ((k % 3) * 2 + 1) / 6, Math.floor(i / width) + (Math.floor(k / 3) * 2 + 1) / 6); for (let j = 0; j < 3; j++) sum[j] += clip(c[j]); }
    for (let j = 0; j < 3; j++) bytes[i * 3 + j] = Math.round((sum[j] / (edge[i] ? 9 : 1)) ** 0.8 * 255);
  }
  return bytes;
}
