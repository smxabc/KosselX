import { expect, it } from "vitest";
import { matchRequirements } from "@kosselx/matching-engine";
import { readCatalog } from "../scripts/catalog-lib.ts";
const { products, evidenceReviews } = readCatalog();
it("keeps a source purchase distinct from free usage and from a subscription", () => {
  const rows = matchRequirements(
    products,
    {
      rightsType: "project-acquisition",
      budget: { model: "source-acquisition", max: 2500, currency: "EUR" },
    },
    evidenceReviews,
  );
  expect(rows.filter((r) => r.eligible).map((r) => r.product.id)).toEqual(["signal-shelf"]);
  expect(rows.find((r) => r.product.id === "minutesheet")?.mandatoryGaps).toHaveLength(2);
});
it("counts only receipts for the exact capability, product and version in reviewed mode", () => {
  const p = products.find((v) => v.id === "minutesheet");
  if (!p) throw new Error("Missing MinuteSheet demo manifest.");
  const req = { required: ["offline-work", "data-export"] };
  const good = matchRequirements([p], req, evidenceReviews)[0];
  expect(good.eligible).toBe(true);
  expect(good.evidence).toHaveLength(1);
  expect(good.evidenceBasis).toBe("reviewed-artifacts");
  expect(good.gaps).toEqual(["Functional evidence missing for: offline-work"]);
  for (const change of [
    { productVersion: "9.0.0" },
    { capabilityId: "invoice-generation" },
    { productId: "another" },
  ]) {
    const receipts = evidenceReviews.map((r) => ({ ...r, ...change }));
    const row = matchRequirements([p], req, receipts)[0];
    expect(row.evidence).toEqual([]);
    expect(row.mandatoryGaps).toEqual([]);
  }
});
