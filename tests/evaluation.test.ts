import { expect, it } from "vitest";
import {
  evaluateProduct,
  prepareEvaluation,
  type EvaluationProvider,
} from "../packages/evaluation/src/index.ts";
import { readCatalog } from "../scripts/catalog-lib.ts";
import type { VerificationReport } from "@kosselx/protocol";
import report from "../docs/protocol/examples/valid-report.json" with { type: "json" };

const fixtureProduct = readCatalog().products.find((p) => p.id === "minutesheet");
if (!fixtureProduct) throw new Error("Missing MinuteSheet demo manifest.");
const product = fixtureProduct;
it("distinguishes missing functional evidence from publisher citations", async () => {
  const at = new Date("2026-11-27T00:00:00Z");
  const evaluation = await evaluateProduct(product, { at });
  expect(evaluation).toEqual(await evaluateProduct(product, { at }));
  expect(evaluation.missingEvidence).toContain("No functional evidence cited for offline-work.");
  expect(evaluation.availableEvidence[0].origin).toBe("publisher-citation/developer-functional");
  expect(() => prepareEvaluation(product, report as VerificationReport)).toThrow(/revision/);
});
it("keeps provider observations separate from input facts and validates limitations", async () => {
  const method = {
    kind: "subjective-ai",
    provider: "test-fixture",
    model: "fixture/1",
    methodology: "Interface contract test.",
  } as const;
  const fixture: EvaluationProvider = {
    method,
    async assess(input) {
      input.missingEvidence.length = 0;
      return { observations: ["Synthetic test observation."], limitations: ["Fixture only."] };
    },
  };
  const result = await evaluateProduct(product, { provider: fixture });
  expect(result.missingEvidence.length).toBeGreaterThan(0);
  expect(result.method).toEqual(method);
  await expect(
    evaluateProduct(product, {
      provider: {
        method,
        async assess() {
          return { observations: [], limitations: [] };
        },
      },
    }),
  ).rejects.toThrow();
});
