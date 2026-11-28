import { createHash } from "node:crypto";
import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, resolve, sep } from "node:path";
import { getProductCommerce, validateProduct, type Product } from "@kosselx/protocol";
import { z } from "zod";
export const root = fileURLToPath(new URL("../", import.meta.url));
const id = z
  .string()
  .regex(/^[a-z0-9]+(?:[.-][a-z0-9]+)*$/)
  .max(80);
const taxonomy = z
  .array(z.strictObject({ id, name: z.string().min(1).max(100), description: z.string().min(1).max(1000) }))
  .max(256);
const reviews = z
  .array(
    z.strictObject({
      id,
      sha256: z.string().regex(/^[a-f0-9]{64}$/),
      scope: z.enum(["fictional-demo", "authorized-listing"]),
      sellerContactUrl: z.string().max(500).optional(),
    }),
  )
  .max(500);
const evidenceLedger = z
  .array(
    z.strictObject({
      productId: id,
      productVersion: z.string().min(1).max(80),
      capabilityId: id,
      evidenceId: id,
      artifact: z
        .string()
        .regex(/^evidence\/[a-z0-9]+(?:-[a-z0-9]+)*\.json$/)
        .max(100),
      sha256: z.string().regex(/^[a-f0-9]{64}$/),
    }),
  )
  .max(500);
const attestation = z.object({
  productId: id,
  productVersion: z.string(),
  capability: id,
  kind: z.enum(["developer-functional", "independent-functional"]),
  sourceCommit: z.string().regex(/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/u).optional(),
  origin: z.string().trim().min(1),
  status: z.literal("PASS"),
  checks: z.array(z.string().trim().min(1)).min(1),
});

const utf8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });

export function readPublicCatalogFile(checkout: string, relative: string) {
  const directory = join(checkout, "catalog");
  const path = resolve(directory, relative);
  if (!path.startsWith(directory + sep)) throw new Error("Catalog input escapes its directory.");
  const stat = lstatSync(path);
  if (realpathSync(path) !== path || !stat.isFile() || stat.size > 128 * 1024)
    throw new Error("Unsafe or oversized catalog input.");
  return readFileSync(path);
}
function parsePublic(bytes: Uint8Array): unknown {
  return JSON.parse(utf8.decode(bytes));
}
function unique<T extends { id: string }>(list: T[]) {
  if (new Set(list.map((row) => row.id)).size !== list.length)
    throw new Error("Duplicate catalog identifier.");
  return list;
}
function websiteKey(website: string) {
  const url = new URL(website);
  url.hostname = url.hostname.replace(/\.$/u, "");
  url.pathname = url.pathname.replace(/\/+$/u, "");
  url.hash = "";
  url.searchParams.sort();
  return url.href;
}
export function readCatalog(checkout = root) {
  const categories = unique(taxonomy.parse(parsePublic(readPublicCatalogFile(checkout, "categories.json"))));
  const capabilities = unique(taxonomy.parse(parsePublic(readPublicCatalogFile(checkout, "capabilities.json"))));
  const approvals = unique(reviews.parse(parsePublic(readPublicCatalogFile(checkout, "reviewed.json"))));
  const names = readdirSync(join(checkout, "catalog/products")).filter((name) => name.endsWith(".json"));
  if (names.length !== approvals.length) throw new Error("Unreviewed or missing catalog entry.");
  const websites = new Set<string>();
  const publishers = new Map<string, string>();
  const products = approvals.map((review) => {
    const raw = readPublicCatalogFile(checkout, "products/" + review.id + ".json");
    if (createHash("sha256").update(raw).digest("hex") !== review.sha256)
      throw new Error("Content changed since review: " + review.id);
    const product = parsePublic(raw) as Product;
    const result = validateProduct(product);
    if (!result.ok) throw new Error("Invalid " + review.id + ": " + result.errors.join(", "));
    if (product.id !== review.id || product.fictional !== (review.scope === "fictional-demo"))
      throw new Error("Review identity mismatch.");
    if (getProductCommerce(product).sellerContactUrl !== (review.sellerContactUrl ?? null))
      throw new Error("Seller contact requires an exact catalog approval.");
    const priorPublisher = publishers.get(product.publisher.id);
    if (priorPublisher !== undefined && priorPublisher !== product.publisher.name)
      throw new Error("Conflicting names for a catalog publisher ID.");
    publishers.set(product.publisher.id, product.publisher.name);
    if (product.links?.website) {
      const key = websiteKey(product.links.website);
      if (websites.has(key)) throw new Error("Duplicate catalog product website.");
      websites.add(key);
    }
    if (
      !categories.some((c) => c.id === product.category) ||
      product.capabilities.some((c) => !capabilities.some((v) => v.id === c.id))
    )
      throw new Error("Unknown catalog vocabulary.");
    return product;
  });
  if (Buffer.byteLength(JSON.stringify({ apiVersion: "1", products }, null, 2)) > 3_900_000)
    throw new Error("Catalog exceeds alpha transport budget.");
  const evidencePath = "evidence/reviewed.json";
  const evidenceReviews = existsSync(join(checkout, "catalog", evidencePath))
    ? evidenceLedger.parse(parsePublic(readPublicCatalogFile(checkout, evidencePath)))
    : [];
  const artifacts = new Set<string>();
  const functionalEvidenceReviews: typeof evidenceReviews = [];
  for (const receipt of evidenceReviews) {
    const product = products.find((item) => item.id === receipt.productId);
    const evidence = product?.evidence.find((item) => item.id === receipt.evidenceId);
    const capability = product?.capabilities.find((item) => item.id === receipt.capabilityId);
    if (
      !product ||
      product.version !== receipt.productVersion ||
      evidence?.artifact !== receipt.artifact ||
      !capability?.evidenceRefs.includes(receipt.evidenceId)
    )
      throw new Error("Evidence review does not match the reviewed manifest.");
    const raw = readPublicCatalogFile(checkout, receipt.artifact);
    if (createHash("sha256").update(raw).digest("hex") !== receipt.sha256)
      throw new Error("Evidence artifact changed since review.");
    if (artifacts.has(receipt.artifact)) throw new Error("Duplicate evidence artifact path.");
    artifacts.add(receipt.artifact);
    const run = attestation.safeParse(parsePublic(raw));
    if (
      run.success &&
      capability.status === "supported" &&
      run.data.productId === product.id &&
      run.data.productVersion === product.version &&
      run.data.capability === capability.id &&
      run.data.kind === evidence.kind &&
      (!product.repository || run.data.sourceCommit === product.repository.commit) &&
      (!product.fictional || evidence.kind === "developer-functional")
    )
      functionalEvidenceReviews.push(receipt);
  }
  for (const product of products)
    for (const item of product.evidence) {
      if (
        item.artifact &&
        !evidenceReviews.some(
          (r) => r.productId === product.id && r.evidenceId === item.id && r.artifact === item.artifact,
        )
      )
        throw new Error("Local evidence artifact requires maintainer review.");
    }
  return { products, categories, capabilities, approvals, evidenceReviews, functionalEvidenceReviews };
}

export function marketplaceCatalogMode(value: string | undefined = process.env.PUBLIC_CATALOG_MODE) {
  if (value === undefined || value === "demo") return "demo";
  if (value === "live") return "live";
  throw new Error("PUBLIC_CATALOG_MODE must be live or demo.");
}

export function selectMarketplaceCatalog(
  catalog: ReturnType<typeof readCatalog>,
  mode: ReturnType<typeof marketplaceCatalogMode>,
) {
  if (mode === "demo") return catalog;
  const approvals = catalog.approvals.filter((approval) => approval.scope === "authorized-listing");
  const selected = new Set(approvals.map(({ id }) => id));
  return {
    ...catalog,
    approvals,
    products: catalog.products.filter(({ id }) => selected.has(id)),
    evidenceReviews: catalog.evidenceReviews.filter(({ productId }) => selected.has(productId)),
    functionalEvidenceReviews: catalog.functionalEvidenceReviews.filter(({ productId }) => selected.has(productId)),
  };
}
