import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { getProductCommerce } from "@kosselx/protocol/commerce";
import { locales, localizedPath } from "../apps/marketplace/src/i18n/routing.ts";
import { marketplaceCatalogMode, readCatalog, selectMarketplaceCatalog } from "./catalog-lib.ts";
import { reviewedReports } from "./public-reports.ts";

const checkout = fileURLToPath(new URL("../", import.meta.url));
const dist = resolve(checkout, "apps/marketplace/dist");
const local = "https://preview.invalid";
const mode = marketplaceCatalogMode();
const source = readCatalog(checkout);
const { products, approvals, evidenceReviews, functionalEvidenceReviews } = selectMarketplaceCatalog(source, mode);
const productIds = new Set(products.map(({ id }) => id));
const reports = reviewedReports(checkout, source).filter(({ receipt }) => productIds.has(receipt.productId));
const artifacts = readdirSync(dist, { recursive: true, withFileTypes: true }).filter((file) => file.isFile());
const bad = new Set();
const catalogPaths = new Set([
  ...approvals.map(({ id }) => `/manifests/${id}/kosselx.json`),
  ...evidenceReviews.map(({ artifact }) => "/" + artifact),
  ...reports.map(({ path }) => "/" + path),
]);
for (const product of products) {
  for (const resource of ["products", "offers", "evidence"]) catalogPaths.add(`/api/v1/${resource}/${product.id}.json`);
  for (const locale of locales) {
    catalogPaths.add(`/cards/${locale}/${product.id}.svg`);
    catalogPaths.add(localizedPath(`/products/${product.id}/`, locale) + "index.html");
    catalogPaths.add(localizedPath(`/publishers/${product.publisher.id}/`, locale) + "index.html");
  }
}
const artifactScope = /^\/(?:[a-z]{2}\/)?(?:products|publishers)\/|^\/(?:cards|evidence|manifests|reports|api\/v1\/(?:products|offers|evidence))\//u;
const seenCatalogPaths = new Set();
let links = 0;
for (const entry of artifacts) {
  const file = join(entry.parentPath, entry.name);
  const path = "/" + relative(dist, file).split(sep).join("/");
  if (path.split("/").some((segment) => segment.startsWith(".")) || /\.(?:map|env|pem|key|log)$/i.test(path))
    bad.add("unexpected output " + path);
  if (path.split("/").some((segment) => / [0-9]+(?:\.|$)/u.test(segment)))
    bad.add("unexpected duplicate file " + path);
  if (artifactScope.test(path)) {
    seenCatalogPaths.add(path);
    if (!catalogPaths.has(path)) bad.add("unexpected catalog output " + path);
  }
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
for (const path of catalogPaths) {
  if (!seenCatalogPaths.has(path)) bad.add("missing catalog output " + path);
}

const readJson = (path) => JSON.parse(readFileSync(join(dist, path), "utf8"));
const checkJson = (path, body) => {
  if (!isDeepStrictEqual(readJson(path), { apiVersion: "1", ...body }))
    bad.add("catalog JSON differs from selected reviews: " + path);
};
const checkDigest = (path, sha256) => {
  const bytes = readFileSync(join(dist, path));
  if (createHash("sha256").update(bytes).digest("hex") !== sha256)
    bad.add("published digest differs from reviewed bytes: " + path);
};

checkJson("api/v1/products.json", { products });
const offers = products.map((product) => ({
  productId: product.id,
  productVersion: product.version,
  ...getProductCommerce(product),
}));
checkJson("api/v1/offers.json", { offers });
for (const offer of offers) checkJson(`api/v1/offers/${offer.productId}.json`, { offer });
for (const product of products) {
  checkJson(`api/v1/products/${product.id}.json`, { product });
  checkJson(`api/v1/evidence/${product.id}.json`, {
    productId: product.id,
    evidence: product.evidence,
    reviewedArtifacts: evidenceReviews.filter((receipt) => receipt.productId === product.id),
    reviewedFunctionalArtifacts: functionalEvidenceReviews.filter((receipt) => receipt.productId === product.id),
    verificationReports: reports
      .filter(({ receipt }) => receipt.productId === product.id)
      .map(({ receipt, path }) => ({ ...receipt, path })),
  });
}
for (const { id, sha256 } of approvals) checkDigest(`manifests/${id}/kosselx.json`, sha256);
for (const { artifact, sha256 } of evidenceReviews) checkDigest(artifact, sha256);
for (const { path, receipt } of reports) checkDigest(path, receipt.reportSha256);
if (bad.size) throw new Error([...bad].join("\n"));
console.log(
  "Release review:",
  artifacts.length,
  "static files,",
  links,
  "local HTML references,",
  evidenceReviews.length,
  "evidence digest(s) checked.",
);
