import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { matchRequirements, requirementsSchema } from "@kosselx/matching-engine";
import { type Product, type VerificationReport, validateReport } from "@kosselx/protocol";
import { runBuyerAgent } from "../examples/agent-integrations/buyer.ts";
import brief from "../examples/buyer-requests/minutesheet.json" with { type: "json" };
import { evaluateProduct } from "../packages/evaluation/src/index.ts";
import { readCatalog, root } from "./catalog-lib.ts";

const { values } = parseArgs({ options: { keep: { type: "boolean" } } });
const scratch = realpathSync(mkdtempSync(join(tmpdir(), "kosselx-exchange-demo-")));
const project = join(scratch, "software");
const source = join(root, "examples/demo-products/minutesheet");
const sourceCatalog = join(root, "catalog");
const demoCatalog = join(scratch, "catalog");
const cli = join(root, "packages/verify/bin/kosselx.cjs");
const hash = (file: string) => createHash("sha256").update(readFileSync(file)).digest("hex");
const writeJson = (file: string, body: unknown) => writeFileSync(file, JSON.stringify(body, null, 2) + "\n");
const run = (command: string) =>
  execFileSync(process.execPath, [cli, command, project], { encoding: "utf8", timeout: 15000 });
const readJson = (file: string) => JSON.parse(readFileSync(file, "utf8"));

try {
  mkdirSync(project);
  const receipt = readJson(join(sourceCatalog, "evidence/minutesheet-export.json"));
  assert.equal(hash(join(source, "minutesheet.mjs")), receipt.sourceSha256);
  assert.equal(hash(join(source, "minutesheet.test.mjs")), receipt.checkSha256);
  // Only these repository-owned fixture entry points can execute.
  const sample = execFileSync(process.execPath, [join(source, "minutesheet.mjs")], {
    input: readFileSync(join(source, "time.json")),
    encoding: "utf8",
  });
  assert.equal(sample, 'project,minutes\r\n"Archive",15\r\n"Studio",75\r\n');
  const tap = execFileSync(
    process.execPath,
    ["--test", "--test-reporter=tap", join(source, "minutesheet.test.mjs")],
    { encoding: "utf8" },
  );
  assert.match(tap, /# pass 3\b/);
  for (const file of ["minutesheet.mjs", "minutesheet.test.mjs", "time.json", "README.md", "LICENSE"])
    copyFileSync(join(source, file), join(project, file));
  const started = performance.now();
  run("init");
  const manifestFile = join(project, "kosselx.json");
  const starter: Product = readJson(manifestFile);
  const answers: Product = readJson(join(sourceCatalog, "products/minutesheet.json"));
  assert.equal(starter.protocolVersion, answers.protocolVersion);
  writeJson(manifestFile, Object.assign(starter, answers));
  run("validate");
  run("verify");
  run("submit");
  const packageMs = Math.round(performance.now() - started);
  const bundle = join(project, "kosselx-submission");
  const report: VerificationReport = readJson(join(bundle, "kosselx-report.json"));
  assert.ok(validateReport(report).ok);
  assert.equal(report.checks.find((c) => c.id === "functional-evidence")?.status, "NOT_TESTED");
  const curated = readCatalog();
  const approval = curated.approvals.find((x) => x.id === answers.id);
  assert.ok(approval && approval.scope === "fictional-demo");
  assert.equal(
    hash(join(bundle, "kosselx.json")),
    approval.sha256,
    "Submission differs from the pre-reviewed fictional fixture",
  );
  mkdirSync(join(demoCatalog, "products"), { recursive: true });
  mkdirSync(join(demoCatalog, "evidence"));
  for (const name of ["categories.json", "capabilities.json"])
    copyFileSync(join(sourceCatalog, name), join(demoCatalog, name));
  const others = curated.approvals.filter((r) => r.id !== answers.id);
  for (const entry of others)
    copyFileSync(
      join(sourceCatalog, "products", entry.id + ".json"),
      join(demoCatalog, "products", entry.id + ".json"),
    );
  const evidenceLedger = join(demoCatalog, "evidence/reviewed.json");
  const othersEvidence = curated.evidenceReviews.filter((r) => r.productId !== answers.id);
  for (const row of othersEvidence)
    copyFileSync(join(sourceCatalog, row.artifact), join(demoCatalog, row.artifact));
  writeJson(join(demoCatalog, "reviewed.json"), others);
  writeJson(evidenceLedger, othersEvidence);
  const before = readCatalog(scratch).products.length;
  // Replay the pinned fictional fixture record. Real listings require separate human review.
  copyFileSync(join(bundle, "kosselx.json"), join(demoCatalog, "products", answers.id + ".json"));
  for (const r of curated.evidenceReviews.filter((r) => r.productId === answers.id))
    copyFileSync(join(sourceCatalog, r.artifact), join(demoCatalog, r.artifact));
  copyFileSync(join(sourceCatalog, "reviewed.json"), join(demoCatalog, "reviewed.json"));
  copyFileSync(join(sourceCatalog, "evidence/reviewed.json"), evidenceLedger);
  const catalog = readCatalog(scratch);
  assert.equal(catalog.products.length, before + 1);
  const req = requirementsSchema.parse(brief);
  const human = matchRequirements(catalog.products, req, catalog.functionalEvidenceReviews)[0];
  const agent = await runBuyerAgent(scratch, req);
  assert.equal(human.product.id, answers.id);
  assert.equal(human.eligible, true);
  assert.equal(agent.product.id, human.product.id);
  assert.deepEqual(agent.gaps, human.gaps);
  assert.equal(agent.evidence[0]?.sha256, hash(join(sourceCatalog, "evidence/minutesheet-export.json")));
  assert.equal(agent.evidence[0]?.productVersion, answers.version);
  assert.equal(agent.comparison.length, 2);
  assert.ok(agent.unmet.some((reason) => reason.includes("invoice-generation")));
  const evaluation = await evaluateProduct(answers, { report });
  console.log(
    JSON.stringify(
      {
        scenario: "Synthetic buyer and fictional listing; the local utility and test executions are real.",
        csv: sample.trim().split("\r\n"),
        functionalTests: 3,
        sourceCommit: receipt.sourceCommit,
        preparedFixtureOnboardingMs: packageMs,
        staticReport: { origin: report.origin, checks: report.checks.length },
        catalog: { before, after: catalog.products.length, reviewedManifestSha256: approval.sha256 },
        buyerRequest: req,
        agent,
        evaluationMethod: evaluation.method,
        missingEvidence: evaluation.missingEvidence,
        ...(values.keep ? { workspace: scratch } : {}),
      },
      null,
      2,
    ),
  );
} finally {
  if (!values.keep) rmSync(scratch, { recursive: true, force: true });
}
