import { describe, it, expect } from "vitest";
import { readCatalog } from "../scripts/catalog-lib.ts";
import { matchRequirements, requirementsSchema } from "@kosselx/matching-engine";
import { searchProducts, getProduct, compareProducts, getProductEvidence, loadProduct } from "@kosselx/sdk";
const { products } = readCatalog();
const bayline =
  products.find((p) => p.id === "bayline") ??
  (() => {
    throw new Error("Missing Bayline fixture");
  })();
describe("marketplace services", () => {
  it("intersects search tokens and filters without promoting planned features", () => {
    expect(searchProducts(products, { query: "workshop BAY", category: bayline.category })).toEqual([
      bayline,
    ]);
    expect(searchProducts([bayline], { capabilities: ["data-export"] })).toEqual([]);
    expect(compareProducts(products, ["fieldnote", "bayline", "fieldnote"]).map((p) => p.id)).toEqual([
      "fieldnote",
      "bayline",
    ]);
    expect(getProduct(products, "unknown")).toBeUndefined();
    expect(getProductEvidence(products, "bayline")).toEqual([]);
  });
  it("exposes every mandatory failure and refuses unknown budgets", () => {
    const row = matchRequirements([bayline], {
      required: ["appointment-booking", "data-export"],
      optional: ["imaginary"],
      budget: { max: 50, model: "monthly", currency: "USD" },
      hosting: "local",
      deployment: "offline",
      license: "MIT",
      technologies: ["Ruby"],
      support: ["phone"],
    })[0];
    expect(row.eligible).toBe(false);
    expect(row.matched).toEqual(["appointment-booking"]);
    expect(row.missing).toEqual(["data-export"]);
    expect(row.gaps).toHaveLength(8);
    expect(
      matchRequirements([bayline], { budget: { max: 468, model: "annual", currency: "EUR" } })[0].eligible,
    ).toBe(true);
  });
  it("orders by evidence of the requested capability and then stable tie breaks", () => {
    const proved = structuredClone(bayline);
    proved.id = "z-fixture";
    proved.evidence = [
      { id: "run", kind: "developer-functional", summary: "Benchmark fixture", artifact: "synthetic.json" },
    ];
    proved.capabilities[0].evidenceRefs = ["run"];
    const rows = matchRequirements([bayline, proved], { required: ["appointment-booking"] });
    expect(rows[0].product.id).toBe("z-fixture");
    expect(rows[0].evidence[0]).toContain("developer-functional");
    expect(matchRequirements([proved, bayline], { required: ["role-based-access"] })[0].product.id).toBe(
      "bayline",
    );
    expect(rows[0].alternatives).toEqual(["bayline"]);
  });
  it("bounds queries and literal input", async () => {
    expect(() => searchProducts(products, { query: "a".repeat(201) })).toThrow();
    expect(searchProducts(products, { query: "<script>" })).toEqual([]);
    expect(requirementsSchema.safeParse({ required: Array(33).fill("x") }).success).toBe(false);
    expect(requirementsSchema.safeParse({ secret: "x" }).success).toBe(false);
    await expect(loadProduct("http://127.0.0.1", "../other")).rejects.toThrow("Invalid product ID");
  });
});
