// Локальный запуск: node prototype/ui/serve.mjs, затем http://localhost:4173/ui/
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(process.argv[2] ?? fileURLToPath(new URL("..", import.meta.url)));
const types = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8"
};

createServer(async (request, response) => {
  try {
    const { pathname } = new URL(request.url, "http://localhost");
    if (pathname === "/" || pathname === "/ui") {
      response.writeHead(302, { location: "/ui/" }).end();
      return;
    }
    const path = resolve(root, "." + decodeURIComponent(pathname) + (pathname.endsWith("/") ? "index.html" : ""));
    if (!path.startsWith(root + sep)) throw new Error("Вне папки прототипа");
    const body = await readFile(path);
    response.writeHead(200, { "content-type": types[extname(path)] ?? "application/octet-stream", "cache-control": "no-store" }).end(body);
  } catch {
    response.writeHead(404, { "content-type": "text/plain; charset=utf-8" }).end("Не найдено");
  }
}).listen(4173, "127.0.0.1", () => console.log("http://localhost:4173/ui/"));
