// The photos and the film of the demo, computed by demo/balls.mjs. Needs ffmpeg.
// node tools/make_media.mjs [photos] [film]     writes demo/media
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { draw } from "../demo/balls.mjs";

const OUT = fileURLToPath(new URL("../demo/media/", import.meta.url));
const VIEWS = { noon: { angle: 0.55, height: 1.9, away: 7 }, evening: { angle: 5, height: 1.35, away: 6.6 }, night: { angle: 4, height: 2.3, away: 7.2 }, teal: { angle: 5.35, height: 3.6, away: 7.6 } };
const FRAMES = 192, FPS = 24;
/** One round of the camera. */
const frame = (i) => { const a = (2 * Math.PI * i) / FRAMES; return draw(960, 540, { mood: "noon", angle: 0.55 + a, height: 1.9 + 0.55 * Math.sin(a), away: 6.6 + 0.7 * Math.cos(2 * a) }); };

const ffmpeg = (size, ...options) => {
  const p = spawn("ffmpeg", ["-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", size, "-r", String(FPS), "-i", "-", ...options, "-map_metadata", "-1"].flat(), { stdio: ["pipe", "inherit", "inherit"] });
  return { write: async (b) => { if (!p.stdin.write(b)) await once(p.stdin, "drain"); }, end: async () => { p.stdin.end(); const [code] = await once(p, "close"); if (code) throw new Error(`ffmpeg ended with ${code}`); } };
};
const picture = async (file, [w, h], bytes, quality, small) => {
  const f = ffmpeg(`${w}x${h}`, small ? ["-vf", `scale=${small}:flags=lanczos`] : [], "-c:v", "libwebp", "-quality", String(quality), "-compression_level", "6", "-f", "webp", `${OUT}${file}.webp`);
  await f.write(bytes);
  await f.end();
  console.log(`${file}.webp`, statSync(`${OUT}${file}.webp`).size, "bytes");
};

mkdirSync(OUT, { recursive: true });
const what = process.argv.slice(2), all = !what.length;
if (all || what.includes("photos")) {
  for (const [mood, view] of Object.entries(VIEWS)) {
    const bytes = draw(1280, 960, { mood, ...view });
    await picture(mood, [1280, 960], bytes, 86);
    await picture(`${mood}-small`, [1280, 960], bytes, 84, "400:300");
  }
}
if (all || what.includes("film")) {
  const f = ffmpeg("960x540", "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "25", "-g", String(FPS), "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", `${OUT}spheres.mp4`);
  const start = process.cpuUsage(), first = frame(0);
  for (let i = 0; i < FRAMES; i++) await f.write(i ? frame(i) : first);
  await f.end();
  const { user } = process.cpuUsage(start);
  console.log("spheres.mp4", statSync(`${OUT}spheres.mp4`).size, "bytes,", FRAMES, "frames,", (user / 1e6 / FRAMES).toFixed(2), "s of one processor core for a frame");
  await picture("spheres", [960, 540], first, 84);
}
