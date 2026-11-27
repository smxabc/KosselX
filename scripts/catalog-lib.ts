import { createHash } from "node:crypto";
import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { validateProduct, type Product } from "@kosselx/protocol";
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

function readPublic(checkout: string, relative: string) {
  const path = join(checkout, "catalog", relative);
  if (realpathSync(path) !== path || !lstatSync(path).isFile() || lstatSync(path).size > 128 * 1024)
    throw new Error("Unsafe or oversized catalog input.");
  return readFileSync(path, "utf8");
}
function unique<T extends { id: string }>(list: T[]) {
  if (new Set(list.map((row) => row.id)).size !== list.length)
    throw new Error("Duplicate catalog identifier.");
  return list;
}
export function readCatalog(checkout = root) {
  const categories = unique(taxonomy.parse(JSON.parse(readPublic(checkout, "categories.json"))));
  const capabilities = unique(taxonomy.parse(JSON.parse(readPublic(checkout, "capabilities.json"))));
  const approvals = unique(reviews.parse(JSON.parse(readPublic(checkout, "reviewed.json"))));
  const names = readdirSync(join(checkout, "catalog/products")).filter((name) => name.endsWith(".json"));
  if (names.length !== approvals.length) throw new Error("Unreviewed or missing catalog entry.");
  const products = approvals.map((review) => {
    const raw = readPublic(checkout, "products/" + review.id + ".json");
    if (createHash("sha256").update(raw).digest("hex") !== review.sha256)
      throw new Error("Content changed since review: " + review.id);
    const product = JSON.parse(raw) as Product;
    const result = validateProduct(product);
    if (!result.ok) throw new Error("Invalid " + review.id + ": " + result.errors.join(", "));
    if (product.id !== review.id || product.fictional !== (review.scope === "fictional-demo"))
      throw new Error("Review identity mismatch.");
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
    ? evidenceLedger.parse(JSON.parse(readPublic(checkout, evidencePath)))
    : [];
  const artifacts = new Set<string>();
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
    const raw = readPublic(checkout, receipt.artifact);
    if (createHash("sha256").update(raw).digest("hex") !== receipt.sha256)
      throw new Error("Evidence artifact changed since review.");
    if (artifacts.has(receipt.artifact)) throw new Error("Duplicate evidence artifact path.");
    artifacts.add(receipt.artifact);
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
  return { products, categories, capabilities, approvals, evidenceReviews };
}
