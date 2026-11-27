import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const checkout = fileURLToPath(new URL("../", import.meta.url));
const dist = resolve(checkout, "apps/marketplace/dist");
const local = "https://preview.invalid";
const receipts = JSON.parse(readFileSync(join(checkout, "catalog/evidence/reviewed.json"), "utf8"));
const artifacts = readdirSync(dist, { recursive: true, withFileTypes: true }).filter((file) => file.isFile());
const bad = new Set();
let links = 0;
for (const entry of artifacts) {
  const file = join(entry.parentPath, entry.name);
  const path = "/" + relative(dist, file).split(sep).join("/");
  if (path.split("/").some((segment) => segment.startsWith(".")) || /\.(?:map|env|pem|key|log)$/i.test(path))
    bad.add("unexpected output " + path);
  if (path.split("/").some((segment) => / [0-9]+(?:\.|$)/u.test(segment)))
    bad.add("unexpected duplicate file " + path);
  if (!entry.name.endsWith(".html")) continue;
  if (!["index.html", "404.html"].includes(entry.name)) bad.add("unexpected HTML file " + path);
  const text = readFileSync(file, "utf8");
  if (!text.includes("<h1") || !text.includes("<title>")) bad.add("missing title or heading " + path);
  for (const [, raw] of text.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    // The domain is immaterial. Only same-origin paths are resolved on disk.
    const url = new URL(raw.replaceAll("&amp;", "&"), local + path.replace(/index\.html$/, ""));
    if (["mailto:info@macsloop.de", "tel:+4917657655781"].includes(raw)) continue;
    if (!["https:", "http:"].includes(url.protocol)) {
      bad.add("unexpected link protocol in " + path);
      continue;
    }
    if (url.origin !== local) continue;
    const candidate = resolve(dist, "." + decodeURIComponent(url.pathname));
    if (!candidate.startsWith(dist + sep) && candidate !== dist) {
      bad.add("path escapes distribution");
      continue;
    }
    if (
      !existsSync(candidate) ||
      (statSync(candidate).isDirectory() && !existsSync(join(candidate, "index.html")))
    )
      bad.add("missing " + url.pathname + " linked by " + path);
    links++;
  }
}
for (const record of JSON.parse(readFileSync(join(checkout, "catalog/reviewed.json"), "utf8"))) {
  const bytes = readFileSync(join(dist, "manifests", record.id, "kosselx.json"));
  if (createHash("sha256").update(bytes).digest("hex") !== record.sha256)
    bad.add("published manifest differs from reviewed bytes");
}
for (const receipt of receipts) {
  const bytes = readFileSync(join(dist, receipt.artifact));
  if (createHash("sha256").update(bytes).digest("hex") !== receipt.sha256)
    bad.add("published evidence differs from reviewed bytes");
}
for (const receipt of JSON.parse(readFileSync(join(checkout, "catalog/reports/reviewed.json"), "utf8"))) {
  const bytes = readFileSync(join(dist, "reports", receipt.productId + ".json"));
  if (createHash("sha256").update(bytes).digest("hex") !== receipt.reportSha256)
    bad.add("published static report differs from reviewed bytes");
}
if (bad.size) throw new Error([...bad].join("\n"));
console.log(
  "Release review:",
  artifacts.length,
  "static files,",
  links,
  "local HTML references,",
  receipts.length,
  "evidence digest(s) checked.",
);
