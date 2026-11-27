import { readFileSync } from "node:fs";
import { afterEach, expect, it, vi } from "vitest";
import { loadCatalog, loadProduct, loadProductEvidence, loadVerificationReport } from "@kosselx/sdk";
import { readCatalog, root } from "../scripts/catalog-lib.ts";
import { reviewedReports } from "../scripts/public-reports.ts";

const catalog = readCatalog();
const { products, evidenceReviews, functionalEvidenceReviews } = catalog;
const origin = "https://catalog.example";
afterEach(() => vi.unstubAllGlobals());
it("refuses unknown API versions, invalid items, duplicates and wrong detail IDs", async () => {
  for (const input of [
    { apiVersion: "2", products },
    { apiVersion: "1", products: [{}] },
    { apiVersion: "1", products: [products[0], products[0]] },
  ]) {
    vi.stubGlobal("fetch", async () => Response.json(input));
    await expect(loadCatalog(origin)).rejects.toThrow();
  }
  vi.stubGlobal("fetch", async () => Response.json({ apiVersion: "1", product: products[0] }));
  await expect(loadProduct(origin, "other")).rejects.toThrow("Product ID mismatch");
});
it("stops large streamed responses and rejects disallowed origins before transport", async () => {
  const fetcher = vi.fn(async () => new Response(new Uint8Array(4 * 1024 * 1024 + 1)));
  vi.stubGlobal("fetch", fetcher);
  await expect(loadCatalog("http://example.org")).rejects.toThrow("HTTPS");
  expect(fetcher).not.toHaveBeenCalled();
  await expect(loadCatalog(origin)).rejects.toThrow("exceeds");
  expect(fetcher.mock.calls).toHaveLength(1);
});

it("reads legacy and enriched evidence responses and verifies their receipt associations", async () => {
  const productId = "ledgerleaf";
  const evidence = products.find(({ id }) => id === productId)?.evidence;
  const legacy = { apiVersion: "1", productId, evidence };
  const enriched = {
    ...legacy,
    reviewedArtifacts: evidenceReviews.filter((row) => row.productId === productId),
    reviewedFunctionalArtifacts: functionalEvidenceReviews.filter((row) => row.productId === productId),
  };
  vi.stubGlobal("fetch", async () => Response.json(legacy));
  await expect(loadProductEvidence(origin, productId)).resolves.toMatchObject({
    evidence, reviewedArtifacts: [], reviewedFunctionalArtifacts: [], verificationReports: [],
  });
  vi.stubGlobal("fetch", async () => Response.json(enriched));
  await expect(loadProductEvidence(origin, productId)).resolves.toMatchObject({
    reviewedArtifacts: enriched.reviewedArtifacts, reviewedFunctionalArtifacts: enriched.reviewedFunctionalArtifacts,
  });
  expect(enriched.reviewedFunctionalArtifacts).toHaveLength(1);
  for (const changes of [
    { reviewedArtifacts: [] },
    { reviewedFunctionalArtifacts: [{ ...enriched.reviewedFunctionalArtifacts[0], capabilityId: "wrong-claim" }] },
    { reviewedArtifacts: [{ ...enriched.reviewedArtifacts[0], artifact: "../check.json" }] },
  ]) {
    vi.stubGlobal("fetch", async () => Response.json({ ...enriched, ...changes }));
    await expect(loadProductEvidence(origin, productId)).rejects.toThrow(/evidence.*receipt/i);
  }
});

it("reads a report receipt only for the requested product and fixes its path to the catalog origin", async () => {
  const { receipt, path } = reviewedReports(root, catalog)[0];
  const evidence = products.find(({ id }) => id === receipt.productId)?.evidence;
  const response = {
    apiVersion: "1", productId: receipt.productId, evidence, verificationReports: [{ ...receipt, path }],
  };
  vi.stubGlobal("fetch", async () => Response.json(response));
  await expect(loadProductEvidence(origin, receipt.productId)).resolves.toMatchObject({
    verificationReports: response.verificationReports,
  });
  for (const changes of [{ path: "//example.com/report.json" }, { productId: "other" }, { reportSha256: "bad" }]) {
    vi.stubGlobal("fetch", async () => Response.json({ ...response, verificationReports: [{ ...receipt, path, ...changes }] }));
    await expect(loadProductEvidence(origin, receipt.productId)).rejects.toThrow("Invalid verification report receipt");
  }
});

it("checks the exact report and manifest bytes and the bound product version", async () => {
  const { receipt, path, raw } = reviewedReports(root, catalog)[0];
  const reference = { ...receipt, path };
  const manifest = readFileSync(new URL(`../catalog/products/${receipt.productId}.json`, import.meta.url), "utf8");
  const manifestPath = `/manifests/${receipt.productId}/kosselx.json`;
  const fetcher = vi.fn(async (url: URL) => {
    expect(url.origin).toBe(origin);
    if (url.pathname === manifestPath) return new Response(manifest);
    expect(url.pathname).toBe(`/${path}`);
    return new Response(raw);
  });
  vi.stubGlobal("fetch", fetcher);
  await expect(loadVerificationReport(origin, { ...reference, path: "../report.json" })).rejects.toThrow("Invalid verification report receipt");
  expect(fetcher).not.toHaveBeenCalled();
  await expect(loadVerificationReport(origin, reference)).resolves.toMatchObject({
    productId: receipt.productId, productVersion: receipt.productVersion, origin: "local-self-inspection",
  });
  await expect(loadVerificationReport(origin, { ...reference, productVersion: "9.0.0" })).rejects.toThrow("scope mismatch");
  for (const changedPath of [manifestPath, `/${path}`]) {
    vi.stubGlobal("fetch", async (url: URL) => {
      const body = url.pathname === manifestPath ? manifest : raw;
      return new Response(body + (url.pathname === changedPath ? "\n" : ""));
    });
    await expect(loadVerificationReport(origin, reference)).rejects.toThrow("digest mismatch");
  }
});
