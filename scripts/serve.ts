import { createServer } from "node:http";
import { createReadStream, readFileSync } from "node:fs";
import { realpath, stat } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const directory = fileURLToPath(new URL("../apps/marketplace/dist", import.meta.url));
const args = process.argv.slice(2);
const port = Number(args[args.indexOf("--port") + 1] || process.env.PORT || 4321);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid preview port.");
const mime: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".xml": "application/xml",
  ".txt": "text/plain",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
};
const rules = readFileSync(resolve(directory, "_headers"), "utf8")
  .trim()
  .split(/\n(?=\/)/)
  .map((block) => {
    const [glob, ...lines] = block.split("\n");
    return {
      prefix: glob.slice(0, -1),
      headers: lines.filter(Boolean).map((line) => {
        const i = line.indexOf(":");
        return [line.slice(0, i).trim(), line.slice(i + 1).trim()];
      }),
    };
  });
createServer(async (req, res) => {
  try {
    if (!["GET", "HEAD"].includes(req.method || "")) {
      res.writeHead(405, { Allow: "GET, HEAD" }).end();
      return;
    }
    const path = decodeURIComponent(new URL(req.url || "/", "http://localhost").pathname);
    if (
      !path.startsWith("/") ||
      path.startsWith("//") ||
      [...path].some((character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127) ||
      path.split("/").some((part) => part.startsWith(".") || (part.startsWith("_") && part !== "_astro")) ||
      path.includes("\\")
    )
      throw new Error();
    const filename = resolve(directory, "." + path + (path.endsWith("/") ? "index.html" : ""));
    const real = await realpath(filename);
    if (!real.startsWith(directory + sep)) throw new Error();
    const info = await stat(real);
    if (info.isDirectory()) {
      res.writeHead(308, { Location: path + "/" }).end();
      return;
    }
    if (!info.isFile()) throw new Error();
    for (const rule of rules)
      if (path.startsWith(rule.prefix)) for (const [key, value] of rule.headers) res.setHeader(key, value);
    res.setHeader("Content-Type", mime[extname(real)] || "application/octet-stream");
    res.setHeader("Content-Length", info.size);
    if (req.method === "HEAD") res.end();
    else
      createReadStream(real)
        .on("error", () => res.destroy())
        .pipe(res);
  } catch {
    res.writeHead(404).end("Not found");
  }
}).listen(port, "127.0.0.1", () => console.log("Preview http://127.0.0.1:" + port));
