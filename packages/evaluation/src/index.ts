import { type Product, type VerificationReport, validateProduct, validateReport } from "@kosselx/protocol";
import { z } from "zod";

const text = z.string().trim().min(1).max(2000);
const providerDescription = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("deterministic"), engine: text, methodology: text }),
  z.strictObject({ kind: z.literal("subjective-ai"), provider: text, model: text, methodology: text }),
]);
const commentary = z.strictObject({
  observations: z.array(text).max(100),
  limitations: z.array(text).min(1).max(100),
});
export type EvaluationMethod = z.infer<typeof providerDescription>;
export interface EvaluationInputs {
  subject: { productId: string; version: string; commit: string | null };
  declarations: { capabilityId: string; status: Product["capabilities"][number]["status"] }[];
  availableEvidence: { id: string; origin: string; description: string }[];
  missingEvidence: string[];
}

export function prepareEvaluation(product: Product, report?: VerificationReport): EvaluationInputs {
  if (!validateProduct(product).ok) throw new Error("Invalid evaluation manifest.");
  if (
    report &&
    (!validateReport(report).ok ||
      report.productId !== product.id ||
      report.productVersion !== product.version ||
      (report.commit && product.repository && report.commit !== product.repository.commit))
  ) {
    throw new Error("Report does not match this manifest revision.");
  }
  const functional = new Set(
    product.evidence
      .filter((e) => e.kind === "developer-functional" || e.kind === "independent-functional")
      .map((e) => e.id),
  );
  const missingEvidence = product.capabilities
    .filter((c) => c.status === "supported" && !c.evidenceRefs.some((ref) => functional.has(ref)))
    .map((c) => "No functional evidence cited for " + c.id + ".");
  if (!report) missingEvidence.push("No matching local verification report supplied.");
  const availableEvidence = product.evidence.map((e) => ({
    id: "manifest/" + e.id,
    origin: "publisher-citation/" + e.kind,
    description: e.summary,
  }));
  for (const check of report?.checks ?? []) {
    if (check.status === "NOT_TESTED")
      missingEvidence.push("Local inspection did not test " + check.id + ".");
    availableEvidence.push({
      id: "report/" + check.id,
      origin: "local-self-inspection/" + check.kind,
      description: check.status + " — " + check.summary,
    });
  }
  return {
    subject: {
      productId: product.id,
      version: product.version,
      commit: report?.commit ?? product.repository?.commit ?? null,
    },
    declarations: product.capabilities.map((c) => ({ capabilityId: c.id, status: c.status })),
    availableEvidence,
    missingEvidence,
  };
}

/** Implement in a trusted caller's process. Model output has no authority to set facts or grades. */
export interface EvaluationProvider {
  method: EvaluationMethod;
  assess(input: EvaluationInputs): Promise<z.infer<typeof commentary>>;
}

export const citationReview: EvaluationProvider = {
  method: {
    kind: "deterministic",
    engine: "kosselx-citation-review/1",
    methodology:
      "List manifest citations and supplied local checks. Flag supported capabilities without a functional citation.",
  },
  async assess(input) {
    return {
      observations: [
        `${input.declarations.length} capability declarations; ${input.availableEvidence.length} evidence records supplied.`,
      ],
      limitations: [
        "A citation does not establish a passing result, authorship or independent reproduction. No software was executed by this evaluation.",
      ],
    };
  },
};

export async function evaluateProduct(
  product: Product,
  options: {
    report?: VerificationReport;
    provider?: EvaluationProvider;
    at?: Date;
  } = {},
) {
  const provider = options.provider ?? citationReview;
  const method = providerDescription.parse(provider.method);
  const evaluatedAt = (options.at ?? new Date()).toISOString();
  const input = prepareEvaluation(product, options.report);
  const review = commentary.parse(await provider.assess(structuredClone(input)));
  return { formatVersion: 1 as const, method, evaluatedAt, ...input, ...review };
}
