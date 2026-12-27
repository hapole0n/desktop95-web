// A small server for this folder: node tools/serve.mjs prints the address. The pages also open with a double click, only import needs a server.
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".webp": "image/webp", ".avif": "image/avif", ".mp4": "video/mp4", ".woff2": "font/woff2" };

/** Serves a folder on a free port of this computer and gives { url, close }. */
export const serve = (folder = fileURLToPath(new URL("..", import.meta.url)), port = 0) => new Promise((done) => {
  const server = createServer((q, r) => {
    let path;
    try { path = join(folder, normalize(decodeURIComponent(new URL(q.url, "http://x").pathname))); } catch { r.writeHead(400).end(); return; }
    if (!path.startsWith(normalize(folder + sep).slice(0, -1))) { r.writeHead(403).end(); return; }
    const file = existsSync(path) && statSync(path).isDirectory() ? join(path, "index.html") : path;
    if (!existsSync(file)) { r.writeHead(404).end("not found"); return; }
    const size = statSync(file).size, part = /bytes=(\d+)-(\d*)/.exec(q.headers.range ?? ""), [from, to] = part ? [+part[1], part[2] ? +part[2] : size - 1] : [0, size - 1]; // films ask for parts of a file
    r.writeHead(part ? 206 : 200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream", "accept-ranges": "bytes", "cache-control": "no-store", "content-length": to - from + 1, ...(part && { "content-range": `bytes ${from}-${to}/${size}` }) });
    createReadStream(file, { start: from, end: to }).pipe(r);
  }).listen(port, "127.0.0.1", () => done({ url: `http://127.0.0.1:${server.address().port}/`, close: () => { server.closeAllConnections(); server.close(); } }));
});

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) console.log((await serve(undefined, +process.argv[2] || 0)).url, "Ctrl+C ends it");
