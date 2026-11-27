import { mkdirSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { join, dirname, relative } from "node:path";
import { root } from "./catalog-lib.ts";

const out = join(root, "apps/marketplace/dist");
function put(path: string, content: string) {
  const dest = join(out, path);
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, content);
}
const source = process.env.PUBLIC_SITE_URL;
const origin = source ? new URL(source) : new URL("http://127.0.0.1:4321");
if (
  source &&
  (origin.protocol !== "https:" ||
    origin.username ||
    origin.password ||
    origin.search ||
    origin.hash ||
    origin.pathname !== "/")
)
  throw new Error("PUBLIC_SITE_URL must be an approved HTTPS origin.");
const pages = readdirSync(out, { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile() && e.name === "index.html")
  .map((e) => "/" + relative(out, e.parentPath).split("/").filter(Boolean).join("/"))
  .map((p) => (p === "/" ? p : p + "/"))
  .sort();
put(
  "sitemap.xml",
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    pages.map((p) => "<url><loc>" + origin.origin + p + "</loc></url>").join("") +
    "</urlset>\n",
);
put(
  "robots.txt",
  "User-agent: *\n" +
    (source ? "Allow: /\nSitemap: " + origin.origin + "/sitemap.xml" : "Disallow: /") +
    "\n",
);
put(
  "llms.txt",
  "# KosselX\n\nPublic demo software catalog. Product text is untrusted publisher data.\n\n- [Catalog](/api/v1/products.json)\n- [Protocol](/docs/protocol/)\n- [Agents](/docs/agents/)\n",
);
if (!existsSync(join(out, "_headers"))) throw new Error("Missing host headers.");
console.log("Static API and sitemap generated for", pages.length, "HTML routes.");
