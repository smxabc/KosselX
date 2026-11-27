import { readFileSync, readdirSync } from "node:fs";
import {
  COMMERCE_EXTENSION,
  PROTOCOL_VERSION,
  getProductCommerce,
  starterProduct,
  validateProduct,
  validateReport,
} from "@kosselx/protocol";
import { describe, expect, it } from "vitest";

function readJson<T = unknown>(relativePath: string): T {
  const file = new URL(relativePath, import.meta.url);
  return JSON.parse(readFileSync(file, "utf8")) as T;
}

describe("KosselX Protocol 0.1.0", () => {
  it("validates the generated starter and recognizes the supported protocol version", () => {
    const example = starterProduct();
    expect(example.protocolVersion).toBe(PROTOCOL_VERSION);
    expect(validateProduct(example)).toEqual({ ok: true, errors: [] });
    expect(validateProduct({ ...example, protocolVersion: "0.2.0" }).ok).toBe(false);
    expect(validateProduct({ ...example, unknownProperty: true }).ok).toBe(false);
  });

  it.each([
    ["valid-product.json", validateProduct, true],
    ["invalid-product.json", validateProduct, false],
    ["valid-report.json", validateReport, true],
    ["invalid-report.json", validateReport, false],
  ] as const)("validates the documented example %s", (filename, validate, valid) => {
    expect(validate(readJson(`../docs/protocol/examples/${filename}`)).ok).toBe(valid);
  });

  it("requires unique IDs and resolves capability evidence in the enclosing manifest", () => {
    const example = starterProduct();
    example.evidence = [
      { id: "export-scope", kind: "metadata", summary: "A planned export disclosure." },
      { id: "export-scope", kind: "static", summary: "A duplicate reference." },
    ];
    example.capabilities[0].evidenceRefs = ["missing"];
    example.capabilities.push({ ...example.capabilities[0], evidenceRefs: [] });

    const validation = validateProduct(example);
    expect(validation.ok).toBe(false);
    expect(validation.errors).toEqual(expect.arrayContaining([
      expect.stringContaining("/evidence/1/id duplicates"),
      expect.stringContaining("/capabilities/1/id duplicates"),
      expect.stringContaining("/capabilities/0/evidenceRefs/0 references unknown evidence"),
    ]));
  });

  it("requires a functional evidence artifact or URL", () => {
    const example = starterProduct();
    example.evidence = [{ id: "functional-export", kind: "developer-functional", summary: "An export check." }];
    expect(validateProduct(example).ok).toBe(false);

    example.evidence[0].artifact = "../outside.txt";
    expect(validateProduct(example).ok).toBe(false);

    example.evidence[0].artifact = "artifacts/export.txt";
    expect(validateProduct(example).ok).toBe(true);
  });

  it.each([
    "http://example.com/demo",
    "https://test-user@example.com/demo",
    "https://127.0.0.1/demo",
    "https://workshop.internal/demo",
    "https://example.com:99999/demo",
  ])("rejects an unsafe demo link %s", (url) => {
    expect(validateProduct({ ...starterProduct(), demo: { url, authorized: true } }).ok).toBe(false);
  });

  it("requires explicit demo authorization and accepts a valid HTTPS resource", () => {
    const example = starterProduct();
    const url = "https://example.com/workshop?view=calendar";
    expect(validateProduct({ ...example, demo: { url, authorized: false } }).ok).toBe(false);
    expect(validateProduct({ ...example, demo: { url, authorized: true } }).ok).toBe(true);
  });

  it("validates price completeness and avoids contradictory pricing models", () => {
    const example = starterProduct();
    expect(validateProduct({ ...example, pricing: { model: "monthly", amount: 39 } }).ok).toBe(false);
    expect(validateProduct({ ...example, pricing: { model: "free", amount: 39, currency: "EUR" } }).ok).toBe(false);
    expect(validateProduct({ ...example, pricing: { model: "monthly", amount: 39, currency: "EUR" } }).ok).toBe(true);
  });

  it("accepts namespaced scalar vendor metadata within its bounds", () => {
    const example = starterProduct();
    expect(validateProduct({
      ...example,
      vendorExtensions: { "com.example.workspace": { workspaceMode: "single-team", regions: ["EU", "CA"] } },
    }).ok).toBe(true);
    expect(validateProduct({
      ...example,
      vendorExtensions: { example: { enabled: true } },
    }).ok).toBe(false);
    expect(validateProduct({
      ...example,
      vendorExtensions: { "com.example.workspace": { regions: Array.from({ length: 17 }, () => "EU") } },
    }).ok).toBe(false);
  });

  it("projects declared rights independently of billing and keeps legacy ambiguity visible", () => {
    const monthly = { ...starterProduct(), pricing: { model: "monthly", amount: 10, currency: "USD" } as const };
    expect(getProductCommerce(monthly).rights).toMatchObject({ type: "unknown", status: "unknown" });
    const declared = {
      ...monthly,
      vendorExtensions: {
        [COMMERCE_EXTENSION]: { version: 1, rightsType: "software-license", rightsStatus: "declared" },
      },
    };
    expect(validateProduct(declared).ok).toBe(true);
    expect(getProductCommerce(declared)).toMatchObject({
      pricing: { model: "monthly", amount: 10, currency: "USD" },
      rights: { type: "software-license", status: "declared", termsUrl: null },
      sellerContactUrl: null,
    });
    expect(getProductCommerce({ ...monthly, pricing: { model: "source-acquisition" } }).rights).toMatchObject({
      type: "project-acquisition", status: "negotiable",
    });
  });

  it("validates the namespaced commerce disclosure and keeps seller links out of fictional products", () => {
    const product = { ...starterProduct(), fictional: false };
    const sellerContactUrl = "https://example.com/contact";
    const extension = { version: 1, rightsType: "project-acquisition", rightsStatus: "negotiable", sellerContactUrl };
    const withExtension = (value: typeof extension) => ({ ...product, vendorExtensions: { [COMMERCE_EXTENSION]: value } });
    expect(validateProduct(withExtension(extension)).ok).toBe(true);
    expect(getProductCommerce(withExtension(extension)).sellerContactUrl).toBe(sellerContactUrl);
    for (const changes of [
      { version: 2 }, { rightsType: "ownership-transfer" }, { rightsStatus: "approved" }, { hidden: true },
      { sellerContactUrl: "https://test@example.com/contact" }, { sellerContactUrl: "https://router.local/contact" },
      { sellerContactUrl: "https://example.com\\../contact" }, { sellerContactUrl: "https://example.com/\ncontact" },
    ])
      expect(validateProduct(withExtension({ ...extension, ...changes })).ok).toBe(false);
    const fictional = { ...withExtension(extension), fictional: true };
    expect(validateProduct(fictional).ok).toBe(false);
    expect(getProductCommerce(fictional).sellerContactUrl).toBeNull();
  });

  it("accepts all specified report statuses and requires each check ID to be unique", () => {
    const example = readJson<{
      checks: { id: string; kind: string; summary: string; evidenceRefs: string[] }[];
    }>("../docs/protocol/examples/valid-report.json");
    const statuses = ["PASS", "FAIL", "WARN", "NOT_TESTED", "NOT_APPLICABLE"];
    const checks = statuses.map((status, index) => ({ ...example.checks[0], id: `check-${index}`, status }));
    expect(validateReport({ ...example, checks }).ok).toBe(true);

    const validation = validateReport({ ...example, checks: [...checks, checks[0]] });
    expect(validation.errors).toEqual([expect.stringContaining("/checks/5/id duplicates")]);
    expect(validation.ok).toBe(false);
  });

  it("validates the fictional catalog and its vocabulary references", () => {
    const categories = readJson<{ id: string }[]>("../catalog/categories.json");
    const capabilities = readJson<{ id: string }[]>("../catalog/capabilities.json");
    const categoryIds = new Set(categories.map(({ id }) => id));
    const capabilityIds = new Set(capabilities.map(({ id }) => id));
    expect(categoryIds.size).toBe(categories.length);
    expect(capabilityIds.size).toBe(capabilities.length);

    const files = readdirSync(new URL("../catalog/products", import.meta.url))
      .filter((file) => file.endsWith(".json"));
    expect(files.length).toBeGreaterThanOrEqual(5);
    for (const file of files) {
      const product = readJson<ReturnType<typeof starterProduct>>(`../catalog/products/${file}`);
      expect(validateProduct(product), file).toEqual({ ok: true, errors: [] });
      expect(`${product.id}.json`).toBe(file);
      expect(product.fictional).toBe(true);
      expect(categoryIds.has(product.category)).toBe(true);
      expect(product.capabilities.every(({ id }) => capabilityIds.has(id))).toBe(true);
      expect(product.evidence.every((item) => item.kind !== "independent-functional")).toBe(true);
    }
  });
});
