import type { Evidence, Product, VerificationReport } from "@kosselx/protocol";
import type { ReviewedEvidenceArtifact, ReviewedVerificationReport } from "./search.ts";

const productIdPattern = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/u;
const sha256Pattern = /^[a-f0-9]{64}$/u;
const maxCatalogBytes = 4 * 1024 * 1024;
const maxReviewedFileBytes = 128 * 1024;

async function readBytes(origin: string, path: string, maxBytes = maxCatalogBytes) {
  const base = new URL(origin);
  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(base.hostname);
  if (
    (base.protocol !== "https:" && !(base.protocol === "http:" && loopback)) ||
    base.username ||
    base.password
  )
    throw new Error("Use an HTTPS catalog origin or local loopback.");
  const response = await fetch(new URL(path, base.origin), {
    credentials: "omit",
    redirect: "error",
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok || !response.body) throw new Error("Catalog resource unavailable.");
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        throw new Error(`Catalog resource exceeds ${maxBytes} bytes.`);
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

function parseJson(bytes: Uint8Array): unknown {
  return JSON.parse(new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes));
}

async function readResource(origin: string, path: string): Promise<Record<string, unknown>> {
  const data = parseJson(await readBytes(origin, path));
  if (!data || typeof data !== "object" || !("apiVersion" in data) || data.apiVersion !== "1")
    throw new Error("Unsupported catalog API.");
  return data as Record<string, unknown>;
}

function isProductId(value: unknown): value is string {
  return typeof value === "string" && value.length <= 64 && productIdPattern.test(value);
}

async function checked(value: unknown): Promise<Product> {
  const { validateProduct } = await import("@kosselx/protocol");
  if (!validateProduct(value).ok) throw new Error("Invalid product in catalog.");
  return value as Product;
}
export async function loadCatalog(origin: string) {
  const { products } = await readResource(origin, "/api/v1/products.json");
  if (!Array.isArray(products) || products.length > 500) throw new Error("Invalid catalog size.");
  const list = await Promise.all(products.map(checked));
  if (new Set(list.map((p) => p.id)).size !== list.length) throw new Error("Duplicate product in catalog.");
  return list;
}
export async function loadProduct(origin: string, id: string) {
  if (!isProductId(id)) throw new Error("Invalid product ID.");
  const { product } = await readResource(origin, "/api/v1/products/" + encodeURIComponent(id) + ".json");
  const result = await checked(product);
  if (result.id !== id) throw new Error("Product ID mismatch.");
  return result;
}

function isReceipt(
  value: unknown, id: string, evidence: ReadonlyMap<string, Evidence>,
): value is ReviewedEvidenceArtifact {
  if (value === null || typeof value !== "object") return false;
  const row = value as Partial<Record<keyof ReviewedEvidenceArtifact, unknown>>;
  return (
    row.productId === id &&
    typeof row.productVersion === "string" &&
    row.productVersion.length > 0 && row.productVersion.length <= 64 &&
    isProductId(row.capabilityId) &&
    typeof row.evidenceId === "string" &&
    typeof row.artifact === "string" &&
    row.artifact.length <= 100 && /^evidence\/[a-z0-9]+(?:-[a-z0-9]+)*\.json$/u.test(row.artifact) &&
    row.artifact === evidence.get(row.evidenceId)?.artifact &&
    typeof row.sha256 === "string" && sha256Pattern.test(row.sha256)
  );
}

function readReceipts(value: unknown, id: string, evidence: ReadonlyMap<string, Evidence>) {
  if (value === undefined) return [];
  if (
    !Array.isArray(value) || value.length > 64 || !value.every((row) => isReceipt(row, id, evidence)) ||
    new Set(value.map(({ artifact }) => artifact)).size !== value.length
  )
    throw new Error("Invalid evidence review receipts.");
  return value as ReviewedEvidenceArtifact[];
}

function isReportReceipt(value: unknown): value is ReviewedVerificationReport {
  if (value === null || typeof value !== "object") return false;
  const row = value as Partial<Record<keyof ReviewedVerificationReport, unknown>>;
  return (
    isProductId(row.productId) &&
    row.path === `reports/${row.productId}.json` &&
    typeof row.productVersion === "string" && row.productVersion.length > 0 && row.productVersion.length <= 64 &&
    typeof row.manifestSha256 === "string" && sha256Pattern.test(row.manifestSha256) &&
    typeof row.reportSha256 === "string" && sha256Pattern.test(row.reportSha256)
  );
}

function readReportReceipts(value: unknown, id: string) {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 1 || !value.every((row) => isReportReceipt(row) && row.productId === id))
    throw new Error("Invalid verification report receipt.");
  return value as ReviewedVerificationReport[];
}

/** Reads the chosen catalog's evidence records and receipt claims. Validates shape, not provenance. */
export async function loadProductEvidence(origin: string, id: string) {
  if (!isProductId(id)) throw new Error("Invalid product ID.");
  const data = await readResource(origin, `/api/v1/evidence/${encodeURIComponent(id)}.json`);
  const { validateEvidence } = await import("@kosselx/protocol");
  const evidence: unknown = data.evidence;
  if (data.productId !== id) throw new Error("Product ID mismatch.");
  if (!Array.isArray(evidence) || evidence.length > 64 || !evidence.every((item) => validateEvidence(item).ok))
    throw new Error("Invalid product evidence in catalog.");
  const items = evidence as Evidence[];
  const byId = new Map(items.map((item) => [item.id, item]));
  if (byId.size !== items.length) throw new Error("Duplicate product evidence in catalog.");
  const reviewedArtifacts = readReceipts(data.reviewedArtifacts, id, byId);
  const reviewedFunctionalArtifacts = readReceipts(data.reviewedFunctionalArtifacts, id, byId);
  for (const row of reviewedFunctionalArtifacts) {
    const kind = byId.get(row.evidenceId)?.kind;
    const receipt = reviewedArtifacts.find(({ artifact }) => artifact === row.artifact);
    if (
      (kind !== "developer-functional" && kind !== "independent-functional") ||
      !receipt || receipt.productVersion !== row.productVersion || receipt.capabilityId !== row.capabilityId ||
      receipt.evidenceId !== row.evidenceId || receipt.sha256 !== row.sha256
    )
      throw new Error("Functional evidence requires a matching review receipt.");
  }
  const verificationReports = readReportReceipts(data.verificationReports, id);
  return { productId: id, evidence: items, reviewedArtifacts, reviewedFunctionalArtifacts, verificationReports };
}

async function sha256(bytes: Uint8Array<ArrayBuffer>) {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return Array.from(digest, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** Loads a same-origin report and manifest, checking both exact byte digests and the report's scope. */
export async function loadVerificationReport(origin: string, receipt: ReviewedVerificationReport) {
  if (!isReportReceipt(receipt)) throw new Error("Invalid verification report receipt.");
  const { productId, productVersion, path, manifestSha256, reportSha256 } = receipt;
  const [manifestBytes, reportBytes] = await Promise.all([
    readBytes(origin, `/manifests/${productId}/kosselx.json`, maxReviewedFileBytes),
    readBytes(origin, `/${path}`, maxReviewedFileBytes),
  ]);
  const [manifestDigest, reportDigest] = await Promise.all([sha256(manifestBytes), sha256(reportBytes)]);
  if (manifestDigest !== manifestSha256 || reportDigest !== reportSha256)
    throw new Error("Verification report or manifest digest mismatch.");
  const manifest = await checked(parseJson(manifestBytes));
  const report = parseJson(reportBytes);
  const { validateReport } = await import("@kosselx/protocol");
  if (!validateReport(report).ok) throw new Error("Invalid verification report.");
  const validated = report as VerificationReport;
  if (
    manifest.id !== productId || manifest.version !== productVersion ||
    validated.productId !== productId || validated.productVersion !== productVersion ||
    (validated.commit && manifest.repository && validated.commit !== manifest.repository.commit)
  )
    throw new Error("Verification report scope mismatch.");
  return validated;
}
