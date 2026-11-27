import type { Product } from "@kosselx/protocol";
import { getProductCommerce } from "@kosselx/protocol/commerce";
import { z } from "zod";

const label = z.string().trim().min(1).max(100);
const list = z
  .array(label)
  .max(32)
  .refine((items) => new Set(items).size === items.length, "Duplicate requirement");
export const requirementsSchema = z.strictObject({
  description: z.string().max(2000).optional(),
  required: list.optional(),
  optional: list.optional(),
  deployment: label.optional(),
  license: label.optional(),
  rightsType: z.enum(["software-license", "subscription", "project-acquisition"]).optional(),
  hosting: label.optional(),
  technologies: list.optional(),
  support: list.optional(),
  budget: z
    .strictObject({
      max: z.number().finite().nonnegative().max(1e12),
      currency: z.string().regex(/^[A-Z]{3}$/),
      model: z.enum(["monthly", "annual", "one-time", "source-acquisition"]),
    })
    .optional(),
});
export type Requirements = z.infer<typeof requirementsSchema>;
/** Provider boundary. Any future extractor proposes a draft for buyer confirmation. */
export interface RequirementExtractor {
  extract(text: string): Promise<Requirements>;
}

export function describePrice({ model, amount, currency }: Product["pricing"]) {
  if (model === "free") return "Free software license";
  if (amount === undefined || !currency)
    return model === "open-source" ? "Open source · price unspecified" : "Price on request";
  return currency + " " + amount + " · " + model;
}

function budgetFits(price: Product["pricing"], budget: NonNullable<Requirements["budget"]>) {
  if (price.model === "free") return budget.model !== "source-acquisition";
  if (price.amount === undefined || price.currency !== budget.currency) return false;
  if (price.model === budget.model) return price.amount <= budget.max;
  if (price.model === "monthly" && budget.model === "annual") return price.amount * 12 <= budget.max;
  if (price.model === "annual" && budget.model === "monthly") return price.amount <= budget.max * 12;
  return false;
}

interface EvidenceBinding {
  productId: string;
  productVersion: string;
  capabilityId: string;
  evidenceId: string;
}
function bindingKey(product: string, version: string, capability: string, evidence: string) {
  return JSON.stringify([product, version, capability, evidence]);
}
function assess(product: Product, req: Requirements, reviewed?: ReadonlySet<string>) {
  const supported = product.capabilities.filter((c) => c.status === "supported");
  const ids = new Set(supported.map((c) => c.id));
  const matched = (req.required ?? []).filter((id) => ids.has(id));
  const missing = (req.required ?? []).filter((id) => !ids.has(id));
  const optional = (req.optional ?? []).filter((id) => ids.has(id) && !matched.includes(id));
  const reasons = [
    ...matched.map((id) => "Required capability declared: " + id),
    ...optional.map((id) => "Optional capability declared: " + id),
  ];
  const gaps = missing.map((id) => "Required capability missing: " + id);
  const check = (requested: string | undefined, available: string[], label: string) => {
    if (!requested) return;
    const compatible = available.some((value) => value.toLowerCase() === requested.toLowerCase());
    (compatible ? reasons : gaps).push(
      label + (compatible ? " matches: " : " missing or unknown: ") + requested,
    );
  };
  check(req.deployment, product.deployment.modes, "Deployment");
  check(req.hosting, product.deployment.hosting, "Hosting");
  check(req.license, [product.licensing.id], "License");
  check(req.rightsType, [getProductCommerce(product).rights.type], "Rights type");
  for (const tech of req.technologies ?? []) check(tech, product.technologies, "Technology");
  for (const channel of req.support ?? []) check(channel, product.support.channels, "Support");
  if (req.budget) {
    if (budgetFits(product.pricing, req.budget))
      reasons.push("Declared software price fits budget (recurring rates compared over 12 months).");
    else
      gaps.push(
        "Budget is exceeded or cannot be confirmed from the declared price, currency and billing model.",
      );
  }
  const wanted = new Set([...matched, ...optional]);
  const relevant = supported.filter((c) => wanted.has(c.id));
  const functional = product.evidence.filter(
    (e) => e.kind === "developer-functional" || e.kind === "independent-functional",
  );
  function citations(cap: Product["capabilities"][number]) {
    return functional.filter(
      (record) =>
        cap.evidenceRefs.includes(record.id) &&
        (!reviewed ||
          ((!product.fictional || record.kind !== "independent-functional") &&
            reviewed.has(bindingKey(product.id, product.version, cap.id, record.id)))),
    );
  }
  const covered = relevant.map((cap) => ({ cap, records: citations(cap) }));
  const evidenced = covered.filter((row) => row.records.length).map((row) => row.cap);
  const independent = covered.filter((row) => row.records.some((e) => e.kind === "independent-functional"));
  const relevantIds = new Set(covered.flatMap((row) => row.records.map((record) => record.id)));
  const evidence = functional
    .filter((record) => relevantIds.has(record.id))
    .map((e) => e.kind + ": " + e.id + " — " + e.summary);
  const mandatoryGaps = [...gaps];
  const eligible = mandatoryGaps.length === 0;
  if (relevant.length > evidenced.length)
    gaps.push(
      "Functional evidence missing for: " +
        relevant
          .filter((c) => !evidenced.includes(c))
          .map((c) => c.id)
          .join(", "),
    );
  reasons.push("Manifest updated " + product.updatedAt.slice(0, 10) + ".");
  return {
    product,
    eligible,
    mandatoryGaps,
    evidenceBasis: reviewed ? ("reviewed-artifacts" as const) : ("publisher-declared" as const),
    matched,
    missing,
    reasons,
    gaps,
    evidence,
    price: describePrice(product.pricing),
    alternatives: [] as string[],
    order: [
      Number(eligible),
      matched.length,
      -mandatoryGaps.length,
      optional.length,
      independent.length,
      evidenced.length,
      Date.parse(product.updatedAt),
    ],
  };
}

export function matchRequirements(
  products: readonly Product[],
  input: Requirements,
  reviewedReceipts?: readonly EvidenceBinding[],
) {
  const req = requirementsSchema.parse(input);
  if (products.length > 500) throw new RangeError("Catalog limit is 500 products.");
  if (reviewedReceipts && reviewedReceipts.length > 500)
    throw new RangeError("Review limit is 500 receipts.");
  const reviewed =
    reviewedReceipts &&
    new Set(
      reviewedReceipts.map((r) => bindingKey(r.productId, r.productVersion, r.capabilityId, r.evidenceId)),
    );
  const rows = products.map((product) => assess(product, req, reviewed));
  rows.sort((a, b) => {
    for (let i = 0; i < a.order.length; i++) if (a.order[i] !== b.order[i]) return b.order[i] - a.order[i];
    return a.product.id < b.product.id ? -1 : Number(a.product.id !== b.product.id);
  });
  return rows.map(({ order: _order, ...row }) => ({
    ...row,
    alternatives: rows
      .filter((r) => r.product.id !== row.product.id)
      .slice(0, 2)
      .map((r) => r.product.id),
  }));
}
