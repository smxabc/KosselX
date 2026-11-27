import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type Product, starterProduct } from "@kosselx/protocol";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { runBadgeCli } from "../scripts/badges.js";

let workspace: string;
let project: string;
let output: string;

beforeEach(() => {
  workspace = realpathSync(mkdtempSync(join(tmpdir(), "kosselx-badges-")));
  project = join(workspace, "project");
  output = join(workspace, "badge-output");
  mkdirSync(project);
});

afterEach(() => {
  rmSync(workspace, { recursive: true, force: true });
});

function invoke(args: string[], checkout?: string) {
  let stdout = "";
  let stderr = "";
  const status = runBadgeCli(args, {
    stdout: { write(message) { stdout += message; } },
    stderr: { write(message) { stderr += message; } },
  }, checkout);
  return { status, stdout, stderr };
}

function hash(content: string): string {
  return createHash("sha256").update(content, "utf8").digest("hex");
}

function seedCatalog(product: Product) {
  const catalog = join(workspace, "catalog");
  mkdirSync(join(catalog, "products"), { recursive: true });
  const manifest = join(catalog, "products", `${product.id}.json`);
  const raw = JSON.stringify(product);
  const digest = hash(raw);
  writeFileSync(manifest, raw);
  writeFileSync(join(catalog, "categories.json"), JSON.stringify([{
    id: product.category, name: "Fixture category", description: "A fictional review fixture.",
  }]));
  writeFileSync(join(catalog, "capabilities.json"), JSON.stringify(product.capabilities.map(({ id }) => ({
    id, name: "Fixture capability", description: "A fictional review fixture.",
  }))));
  writeFileSync(join(catalog, "reviewed.json"), JSON.stringify([{
    id: product.id, sha256: digest, scope: "fictional-demo",
  }]));
  return { manifest, raw, digest };
}

function seedFunctionalReview() {
  const product = starterProduct();
  const capability = product.capabilities[0];
  const evidenceId = "export-check";
  const artifact = "evidence/export-check.json";
  capability.status = "supported";
  capability.evidenceRefs = [evidenceId];
  product.evidence = [{
    id: evidenceId,
    kind: "developer-functional",
    summary: "Fixture result for asserting the review gate.",
    artifact,
  }];
  const catalog = seedCatalog(product);
  const evidenceDirectory = join(workspace, "catalog", "evidence");
  mkdirSync(evidenceDirectory);
  const artifactPath = join(workspace, "catalog", artifact);
  const report = {
    productId: product.id, productVersion: product.version, capability: capability.id,
    kind: "developer-functional", origin: "Synthetic fixture author", status: "PASS",
    checks: ["Fixture export returned the expected literal."],
  };
  function setResult(result: typeof report): string {
    const content = JSON.stringify(result);
    const sha256 = hash(content);
    writeFileSync(artifactPath, content);
    writeFileSync(join(evidenceDirectory, "reviewed.json"), JSON.stringify([{
      productId: product.id, productVersion: product.version, capabilityId: capability.id,
      evidenceId, artifact, sha256,
    }]));
    return sha256;
  }
  return { product, capability, catalog, artifactPath, report, setResult };
}

describe("KosselX local badges", () => {
  it("generates an SVG and local Markdown reference only after validating the exact manifest bytes", () => {
    const product = starterProduct();
    product.name = "<existing-markup>Example</existing-markup>";
    const raw = `\uFEFF${JSON.stringify(product, null, 2)}\n`;
    writeFileSync(join(project, "kosselx.json"), raw);
    const result = invoke(["manifest-valid", project, output]);
    const svg = readFileSync(join(output, "kosselx-manifest-valid.svg"), "utf8");
    const markdown = readFileSync(join(output, "README.md"), "utf8");
    const reference = JSON.parse(readFileSync(join(output, "kosselx-manifest-valid.json"), "utf8"));
    expect(result.status).toBe(0);
    expect(svg).toContain("<title id=\"title\">KosselX Manifest Valid</title>");
    expect(svg).not.toContain("existing-markup");
    expect(svg).not.toMatch(/<script\b|\bhref=|<foreignObject\b/iu);
    expect(markdown).toBe("[![KosselX Manifest Valid](./kosselx-manifest-valid.svg)](./kosselx-manifest-valid.json)\n");
    expect(reference).toMatchObject({
      badge: "manifest-valid",
      productId: product.id,
      productVersion: product.version,
      manifestSha256: hash(raw),
    });
    expect(reference).not.toHaveProperty("catalogScope");
    expect(result.stdout).not.toContain(workspace);
  });

  it("rejects invalid or linked manifests without publishing project-controlled errors", () => {
    const sensitive = "private-fixture-property";
    writeFileSync(join(project, "kosselx.json"), JSON.stringify({ [sensitive]: true }));
    const invalid = invoke(["manifest-valid", project, output]);
    expect(invalid.status).toBe(1);
    expect(invalid.stderr).not.toContain(sensitive);
    expect(existsSync(output)).toBe(false);

    const other = join(workspace, "other");
    mkdirSync(other);
    const outside = join(workspace, "valid-outside.json");
    writeFileSync(outside, JSON.stringify(starterProduct()));
    symlinkSync(outside, join(other, "kosselx.json"));
    expect(invoke(["manifest-valid", other, output]).status).toBe(1);
    expect(existsSync(output)).toBe(false);
  });

  it("requires a matching current catalog review and rejects stale digests", () => {
    const product = starterProduct();
    const catalog = seedCatalog(product);
    const missing = invoke(["listed", "unknown-product", output], workspace);
    expect(missing.status).toBe(1);
    expect(existsSync(output)).toBe(false);

    expect(invoke(["listed", product.id, output], workspace).status).toBe(0);
    const reference = JSON.parse(readFileSync(join(output, "kosselx-listed.json"), "utf8"));
    expect(reference).toMatchObject({
      badge: "listed", productId: product.id, manifestSha256: catalog.digest, catalogScope: "fictional-demo",
    });

    writeFileSync(catalog.manifest, `${catalog.raw}\n`);
    const stale = join(workspace, "stale-output");
    expect(invoke(["listed", product.id, stale], workspace).status).toBe(1);
    expect(existsSync(stale)).toBe(false);
  });

  it("refuses Self-Tested even when a reviewed manifest declares developer-functional evidence", () => {
    const product = starterProduct();
    product.evidence = [{
      id: "claimed-test",
      kind: "developer-functional",
      summary: "A publisher-declared test result.",
      url: "https://example.com/test-result.json",
    }];
    product.capabilities[0].status = "supported";
    product.capabilities[0].evidenceRefs = ["claimed-test"];
    seedCatalog(product);
    const result = invoke(["self-tested", product.id, output, "--capability", product.capabilities[0].id], workspace);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("trusted review of developer functional evidence");
    expect(existsSync(output)).toBe(false);
  });

  it("emits a scope-labeled Self-Tested badge for an exact reviewed passing artifact", () => {
    const fixture = seedFunctionalReview();
    const artifactSha256 = fixture.setResult(fixture.report);
    const allProduct = invoke(["self-tested", fixture.product.id, output], workspace);
    expect(allProduct.status).toBe(2);
    const result = invoke(["self-tested", fixture.product.id, output, "--capability", fixture.capability.id], workspace);
    expect(result.status).toBe(0);
    expect(readFileSync(join(output, "kosselx-self-tested.svg"), "utf8")).toContain("Self-Tested · data-export fixture");
    expect(readFileSync(join(output, "README.md"), "utf8")).toContain(
      "[![KosselX Self-Tested · data-export fixture](./kosselx-self-tested.svg)](./kosselx-self-tested.json)",
    );
    const reference = JSON.parse(readFileSync(join(output, "kosselx-self-tested.json"), "utf8"));
    expect(reference).toMatchObject({
      badge: "self-tested", capabilityId: "data-export", evidenceId: "export-check",
      manifestSha256: fixture.catalog.digest, artifactSha256, catalogScope: "fictional-demo",
    });
  });

  it("disallows stale bytes and reviewed artifacts with non-passing or mismatched bodies", () => {
    const fixture = seedFunctionalReview();
    const args = ["self-tested", fixture.product.id, output, "--capability", fixture.capability.id];
    for (const changes of [
      { status: "FAIL" },
      { productVersion: "9.9.9" },
      { productId: "wrong-product" },
      { capability: "wrong-capability" },
      { kind: "independent-functional" },
      { origin: "" },
      { checks: [] },
    ]) {
      fixture.setResult({ ...fixture.report, ...changes });
      expect(invoke(args, workspace).status).toBe(1);
      expect(existsSync(output)).toBe(false);
    }
    fixture.setResult(fixture.report);
    writeFileSync(fixture.artifactPath, `${JSON.stringify(fixture.report)}\n`);
    expect(invoke(args, workspace).status).toBe(1);
    expect(existsSync(output)).toBe(false);
  });

  it("refuses output aliases, traversal and pre-existing folders without changing their contents", () => {
    writeFileSync(join(project, "kosselx.json"), JSON.stringify(starterProduct()));
    mkdirSync(output);
    const marker = join(output, "README.md");
    writeFileSync(marker, "Keep this.");
    expect(invoke(["manifest-valid", project, output]).status).toBe(1);
    expect(invoke(["manifest-valid", project, `${output}/../escape`]).status).toBe(1);
    const alias = join(workspace, "alias");
    symlinkSync(output, alias, "dir");
    expect(invoke(["manifest-valid", project, join(alias, "new")]).status).toBe(1);
    expect(invoke(["manifest-valid", project, alias]).status).toBe(1);
    expect(readFileSync(marker, "utf8")).toBe("Keep this.");
    expect(existsSync(join(output, "new"))).toBe(false);
    expect(existsSync(join(workspace, "escape"))).toBe(false);
  });

  it("keeps credential-like product identifiers out of every badge artifact", () => {
    const product = starterProduct();
    product.id = `sk-${"a".repeat(25)}`;
    writeFileSync(join(project, "kosselx.json"), JSON.stringify(product));
    const result = invoke(["manifest-valid", project, output]);
    expect(result.status).toBe(1);
    expect(result.stderr).not.toContain(product.id);
    expect(existsSync(output)).toBe(false);
  });
});
