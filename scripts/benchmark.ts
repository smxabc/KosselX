import { createHash } from "node:crypto";
import { arch, platform } from "node:os";
import { matchRequirements, requirementsSchema } from "@kosselx/matching-engine";
import { type Product, validateProduct } from "@kosselx/protocol";
import { searchProducts } from "@kosselx/sdk";
import casesJson from "../examples/benchmark/cases.json" with { type: "json" };
import variants from "../examples/benchmark/variants.json" with { type: "json" };
import { readCatalog } from "./catalog-lib.ts";

type BenchmarkCase = (typeof cases)[number];
type Match = ReturnType<typeof matchRequirements>[number];
type MethodName = "Keyword" | "Structured only" | "Evidence-aware";
type SearchResult = { candidates: string[]; matches: Match[] };
type Method = {
  name: MethodName;
  search: (item: BenchmarkCase) => SearchResult;
  evidenceAware: boolean;
};
type GapCount = { expected: number; reported: number; correct: number };

const baseIds = ["bayline", "fieldnote", "handoff-desk", "ledgerleaf", "signal-shelf"];
const warmupRounds = 20;
const measuredRounds = 200;
const cases = casesJson.map((item) => ({
  ...item,
  eligibleIds: [...item.eligibleIds],
  requirements: requirementsSchema.parse(item.requirements),
}));
const byId = new Map(readCatalog().products.map((product) => [product.id, product]));
const base = baseIds.map((id) => {
  const product = byId.get(id);
  if (!product?.fictional) throw new Error(`Missing fictional benchmark base ${id}`);
  return product;
});
const evidenceCorpus = [...base, ...variants.map(createVariant)].sort((a, b) => a.id.localeCompare(b.id, "en"));
const corpusIds = new Set(evidenceCorpus.map((product) => product.id));
if (corpusIds.size !== evidenceCorpus.length) throw new Error("Duplicate benchmark product ID");

for (const item of cases) {
  if (item.eligibleIds.length === 0 ? item.preferredId !== null : !item.eligibleIds.includes(item.preferredId ?? "")) {
    throw new Error(`Inconsistent reference labels in ${item.id}`);
  }
  for (const id of [...item.eligibleIds, ...item.audit.map((entry) => entry.productId)]) {
    if (!corpusIds.has(id)) throw new Error(`Unknown benchmark product ${id} in ${item.id}`);
  }
}

const structureCorpus = evidenceCorpus.map((product) => ({
  ...product,
  evidence: [],
  capabilities: product.capabilities.map((capability) => ({ ...capability, evidenceRefs: [] })),
}));
const methods: Method[] = [
  {
    name: "Keyword",
    search: ({ query }) => ({
      candidates: searchProducts(evidenceCorpus, { query }).map((product) => product.id),
      matches: [],
    }),
    evidenceAware: false,
  },
  {
    name: "Structured only",
    search: (item) => prepareMatch(structureCorpus, item),
    evidenceAware: false,
  },
  {
    name: "Evidence-aware",
    search: (item) => prepareMatch(evidenceCorpus, item),
    evidenceAware: true,
  },
];

function createVariant(variant: (typeof variants)[number]): Product {
  const source = base.find((product) => product.id === variant.sourceId);
  if (!source) throw new Error(`Missing benchmark variant source ${variant.sourceId}`);
  const product = structuredClone(source);
  product.id = variant.id;
  product.name = `${product.name} synthetic fixture`;
  const capability = product.capabilities.find((entry) => entry.id === variant.capabilityId);
  if (capability?.status !== "supported") throw new Error(`Invalid benchmark capability ${variant.capabilityId}`);
  capability.evidenceRefs.push(variant.evidenceId);
  product.evidence.push({
    id: variant.evidenceId,
    kind: "developer-functional",
    summary: "Synthetic ranking fixture. No application was executed.",
    artifact: "examples/benchmark/variants.json",
  });
  const validation = validateProduct(product);
  if (!validation.ok) throw new Error(validation.errors.join("\n"));
  return product;
}

function prepareMatch(products: Product[], item: BenchmarkCase): SearchResult {
  const matches = matchRequirements(products, item.requirements);
  return {
    candidates: matches.filter((match) => match.eligible).map((match) => match.product.id),
    matches,
  };
}

function requiredGaps(match: Match | undefined): string[] {
  if (!match) return [];
  const result = match.missing.map((capability) => `capability:${capability}`);
  for (const gap of match.gaps) {
    if (gap.startsWith("Budget is exceeded")) result.push("budget");
    const constraint = /^(Deployment|Hosting|License|Technology|Support) missing or unknown: (.+)$/u.exec(gap);
    if (constraint) result.push(`${constraint[1].toLowerCase()}:${constraint[2]}`);
  }
  return result;
}

function functionalEvidenceGaps(match: Match | undefined): string[] {
  const prefix = "Functional evidence missing for: ";
  return match?.gaps
    .filter((gap) => gap.startsWith(prefix))
    .flatMap((gap) => gap.slice(prefix.length).split(", ")) ?? [];
}

function addGapCount(count: GapCount, expected: string[], detected: string[]): void {
  const uniqueDetected = new Set(detected);
  count.expected += expected.length;
  count.reported += uniqueDetected.size;
  count.correct += expected.filter((gap) => uniqueDetected.has(gap)).length;
}

function collect(method: Method) {
  let covered = 0;
  let correctTop = 0;
  let eligibleExpected = 0;
  let eligibleFound = 0;
  const required: GapCount = { expected: 0, reported: 0, correct: 0 };
  const evidence: GapCount = { expected: 0, reported: 0, correct: 0 };

  const topByCase = cases.map((item) => {
    const result = method.search(item);
    const top = result.candidates.at(0) ?? null;
    const found = item.eligibleIds.filter((id) => result.candidates.includes(id)).length;
    covered += Number(found > 0);
    correctTop += Number(top === item.preferredId);
    eligibleExpected += item.eligibleIds.length;
    eligibleFound += found;

    for (const audit of item.audit) {
      const match = result.matches.find((row) => row.product.id === audit.productId);
      addGapCount(required, audit.requiredGaps, requiredGaps(match));
      addGapCount(evidence, audit.evidenceGaps, method.evidenceAware ? functionalEvidenceGaps(match) : []);
    }
    return top ?? "—";
  });

  return { topByCase, covered, correctTop, eligibleExpected, eligibleFound, required, evidence };
}

function measure(): Map<MethodName, number> {
  const samples = new Map(methods.map(({ name }) => [name, [] as number[]]));
  for (let round = 0; round < warmupRounds + measuredRounds; round++) {
    for (let offset = 0; offset < methods.length; offset++) {
      const method = methods[(round + offset) % methods.length];
      const start = performance.now();
      for (const item of cases) method.search(item);
      const millisecondsPerQuery = (performance.now() - start) / cases.length;
      if (round >= warmupRounds) samples.get(method.name)?.push(millisecondsPerQuery);
    }
  }
  return new Map([...samples].map(([name, sample]) => {
    sample.sort((a, b) => a - b);
    const middle = Math.floor(sample.length / 2);
    return [name, (sample[middle - 1] + sample[middle]) / 2];
  }));
}

const totals = methods.map(collect);
const timing = measure();
const hasFit = cases.filter((item) => item.eligibleIds.length > 0).length;
const auditCount = cases.reduce((sum, item) => sum + item.audit.length, 0);
const inputDigest = createHash("sha256").update(JSON.stringify({ evidenceCorpus, cases })).digest("hex");
const fraction = (numerator: number, denominator: number) => denominator ? `${numerator}/${denominator}` : "—";
const output = [
  "# KosselX synthetic matching benchmark",
  "",
  `Runtime Node ${process.version} on ${platform()} ${arch()}. ${evidenceCorpus.length} synthetic manifests, ${cases.length} labeled requests and ${auditCount} audited product–request pairs.`,
  "",
  `Input SHA-256 \`${inputDigest}\`.`,
  "",
  "| Method | Fit-case coverage | Eligible candidate recall | Exact top-1 | Required gap recall | Required gap precision | Evidence gap recall | Evidence gap precision | Median ms/query |",
  "| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
  ...methods.map((method, index) => {
    const row = totals[index];
    return `| ${method.name} | ${fraction(row.covered, hasFit)} | ${fraction(row.eligibleFound, row.eligibleExpected)} | ${fraction(row.correctTop, cases.length)} | ${fraction(row.required.correct, row.required.expected)} | ${fraction(row.required.correct, row.required.reported)} | ${fraction(row.evidence.correct, row.evidence.expected)} | ${fraction(row.evidence.correct, row.evidence.reported)} | ${timing.get(method.name)?.toFixed(3)} |`;
  }),
  "",
  "| Request | Expected top result | Keyword | Structured only | Evidence-aware |",
  "| --- | --- | --- | --- | --- |",
  ...cases.map((item, index) =>
    `| ${item.id} | ${item.preferredId ?? "—"} | ${totals.map((row) => row.topByCase[index]).join(" | ")} |`,
  ),
  "",
  `Timing is the median wall-clock duration per query over ${measuredRounds} full request-set rounds after ${warmupRounds} warm-up rounds. It excludes loading the catalog and fixtures. A dash denotes abstention or undefined precision.`,
  "",
  "See [benchmark method and limitations](README.md).",
];
process.stdout.write(`${output.join("\n")}\n`);
