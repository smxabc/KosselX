import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { COMMERCE_EXTENSION, starterProduct, type Product } from "@kosselx/protocol";
import { afterEach, beforeEach, expect, it } from "vitest";
import { marketplaceCatalogMode, readCatalog, selectMarketplaceCatalog } from "../scripts/catalog-lib.ts";
import { reviewedReports } from "../scripts/public-reports.ts";

let checkout: string;
let catalog: string;

const digest = (bytes: string | Buffer) => createHash("sha256").update(bytes).digest("hex");

beforeEach(() => {
  checkout = realpathSync(mkdtempSync(join(tmpdir(), "kosselx-catalog-")));
  catalog = join(checkout, "catalog");
  mkdirSync(join(catalog, "products"), { recursive: true });
  mkdirSync(join(catalog, "evidence"));
  writeFileSync(join(catalog, "categories.json"), JSON.stringify([{
    id: "developer-tools", name: "Developer tools", description: "Tools for developers.",
  }]));
  writeFileSync(join(catalog, "capabilities.json"), JSON.stringify([{
    id: "data-export", name: "Data export", description: "Export structured data.",
  }]));
});

afterEach(() => rmSync(checkout, { recursive: true, force: true }));

function review(products: Product[], contactApprovals: Record<string, string> = {}) {
  const ledger = products.map((product) => {
    const content = JSON.stringify(product);
    writeFileSync(join(catalog, "products", `${product.id}.json`), content);
    return {
      id: product.id,
      sha256: digest(content),
      scope: product.fictional ? "fictional-demo" : "authorized-listing",
      sellerContactUrl: contactApprovals[product.id],
    };
  });
  writeFileSync(join(catalog, "reviewed.json"), JSON.stringify(ledger));
}

it("requires the exact seller URL in the catalog approval and disallows one for fictional examples", () => {
  const fixture = { ...starterProduct(), fictional: false };
  const contact = "https://example.com/contact";
  fixture.vendorExtensions = {
    [COMMERCE_EXTENSION]: { version: 1, rightsType: "subscription", rightsStatus: "declared", sellerContactUrl: contact },
  };
  review([fixture]);
  expect(() => readCatalog(checkout)).toThrow("exact catalog approval");
  review([fixture], { [fixture.id]: `${contact}/` });
  expect(() => readCatalog(checkout)).toThrow("exact catalog approval");
  review([fixture], { [fixture.id]: contact });
  expect(readCatalog(checkout).products).toEqual([fixture]);
  review([{ ...fixture, fictional: true }], { [fixture.id]: contact });
  expect(() => readCatalog(checkout)).toThrow("requires a non-fictional product");
});

it("rejects duplicate normalized product websites and accepts distinct products on one host", () => {
  const a = { ...starterProduct(), links: { website: "https://EXAMPLE.com:443/item/?b=1&a=2#about" } };
  const b = { ...a, id: "secondary-product", links: { website: "https://example.com./item?a=2&b=1" } };
  review([a, b]);
  expect(() => readCatalog(checkout)).toThrow("Duplicate catalog product website");
  b.links.website = "https://example.com/other-item";
  review([a, b]);
  expect(readCatalog(checkout).products).toHaveLength(2);
});

it("accepts catalogs without public reports and requires a ledger when the reports directory exists", () => {
  review([starterProduct()]);
  const data = readCatalog(checkout);
  expect(reviewedReports(checkout, data)).toEqual([]);
  mkdirSync(join(catalog, "reports"));
  expect(() => reviewedReports(checkout, data)).toThrow(/reviewed\.json/u);
});

it("requires one consistent display name for each reviewed publisher ID", () => {
  const first = starterProduct();
  const second = { ...first, id: "second-product" };
  review([first, second]);
  expect(readCatalog(checkout).products).toHaveLength(2);
  second.publisher = { ...first.publisher, name: "Different publisher" };
  review([first, second]);
  expect(() => readCatalog(checkout)).toThrow("Conflicting names for a catalog publisher ID");
});

it("requires an exact, passing and version-scoped attestation for functional ranking", () => {
  const product = starterProduct();
  const receipt = {
    productId: product.id,
    productVersion: product.version,
    capabilityId: "data-export",
    evidenceId: "run-export",
    artifact: "evidence/run-export.json",
  };
  const record = {
    productId: product.id, productVersion: product.version, capability: "data-export", kind: "developer-functional",
    status: "PASS", origin: "Synthetic fixture author", checks: ["The export check passed."],
  };
  product.capabilities[0].status = "supported";
  product.capabilities[0].evidenceRefs = [receipt.evidenceId];
  product.evidence = [{ id: receipt.evidenceId, kind: "developer-functional", summary: "Fixture run.", artifact: receipt.artifact }];
  review([product]);

  const putArtifact = (body: string | Buffer, sha256 = digest(body)) => {
    writeFileSync(join(catalog, receipt.artifact), body);
    writeFileSync(join(catalog, "evidence", "reviewed.json"), JSON.stringify([{ ...receipt, sha256 }]));
  };

  const pass = JSON.stringify(record);
  putArtifact(pass);
  expect(readCatalog(checkout).functionalEvidenceReviews).toEqual([{ ...receipt, sha256: digest(pass) }]);
  for (const constraints of [{ status: "FAIL" }, { capability: "different-capability" }, { productVersion: "1.0.0" }]) {
    putArtifact(JSON.stringify({ ...record, ...constraints }));
    const outcome = readCatalog(checkout);
    expect(outcome.evidenceReviews).toHaveLength(1);
    expect(outcome.functionalEvidenceReviews).toEqual([]);
  }
  product.repository = { url: "https://example.com/product", commit: "a".repeat(40) };
  review([product]);
  putArtifact(pass);
  expect(readCatalog(checkout).functionalEvidenceReviews).toEqual([]);
  putArtifact(JSON.stringify({ ...record, sourceCommit: "b".repeat(40) }));
  expect(readCatalog(checkout).functionalEvidenceReviews).toEqual([]);
  putArtifact(JSON.stringify({ ...record, sourceCommit: product.repository.commit }));
  expect(readCatalog(checkout).functionalEvidenceReviews).toHaveLength(1);
  const malformedUtf8 = Buffer.from(pass);
  malformedUtf8[pass.indexOf("Synthetic")] = 0xff;
  putArtifact(malformedUtf8, digest(malformedUtf8.toString("utf8")));
  expect(() => readCatalog(checkout)).toThrow("Evidence artifact changed since review");
});


it("publishes only authorized rows and their receipts in the live catalog", () => {
  const sample = { ...starterProduct(), id: "demo-product", fictional: true };
  const authorized = { ...starterProduct(), id: "real-product", fictional: false };
  const receipts = [sample, authorized].map((product) => {
    const capability = product.capabilities[0];
    capability.status = "supported";
    capability.evidenceRefs = ["test-result"];
    const artifact = `evidence/${product.id}.json`;
    product.evidence = [{ id: "test-result", kind: "developer-functional", summary: "Export check.", artifact }];
    const content = JSON.stringify({
      productId: product.id,
      productVersion: product.version,
      capability: capability.id,
      kind: "developer-functional",
      status: "PASS",
      origin: "Fixture author",
      checks: ["Export check passed."],
    });
    writeFileSync(join(catalog, artifact), content);
    return {
      productId: product.id,
      productVersion: product.version,
      capabilityId: capability.id,
      evidenceId: "test-result",
      artifact,
      sha256: digest(content),
    };
  });
  review([sample, authorized]);
  writeFileSync(join(catalog, "evidence", "reviewed.json"), JSON.stringify(receipts));
  const full = readCatalog(checkout);
  expect(selectMarketplaceCatalog(full, "demo").products).toHaveLength(2);
  const live = selectMarketplaceCatalog(full, "live");
  expect(live.products).toEqual([authorized]);
  expect(live.approvals.map(({ id }) => id)).toEqual([authorized.id]);
  expect(live.evidenceReviews).toEqual(receipts.slice(1));
  expect(live.functionalEvidenceReviews).toEqual(receipts.slice(1));

  writeFileSync(join(catalog, "products", sample.id + ".json"), "{}");
  expect(() => selectMarketplaceCatalog(readCatalog(checkout), "live")).toThrow("Content changed since review");
});

it("accepts only known marketplace catalog modes", () => {
  expect(marketplaceCatalogMode("live")).toBe("live");
  expect(marketplaceCatalogMode("demo")).toBe("demo");
  expect(() => marketplaceCatalogMode("lve")).toThrow("must be live or demo");
});
