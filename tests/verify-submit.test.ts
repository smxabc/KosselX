import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync,
  symlinkSync, writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { starterProduct, validateReport, type VerificationReport } from "@kosselx/protocol";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { runCli } from "../packages/verify/src/cli.js";

let workspace: string;
let project: string;
let output: string;
const CLI = fileURLToPath(new URL("../packages/verify/bin/kosselx.cjs", import.meta.url));
const MANIFEST = "kosselx.json";
const REPORT = "kosselx-report.json";
const PREVIEW = "listing-preview.html";
const SECRET = `ghp_${"X".repeat(40)}`;

function put(name: string, content: string): void {
  writeFileSync(join(project, name), content);
}

function submit(...args: string[]) {
  let stdout = "";
  let stderr = "";
  const code = runCli(["submit", project, ...args], {
    stdout: { write: (message) => { stdout += message; } },
    stderr: { write: (message) => { stderr += message; } },
  });
  return { code, stdout, stderr };
}

beforeEach(() => {
  workspace = realpathSync(mkdtempSync(join(tmpdir(), "kosselx-submit-")));
  project = join(workspace, "project");
  mkdirSync(project);
  output = join(project, "kosselx-submission");
});

afterEach(() => {
  rmSync(workspace, { recursive: true, force: true });
});

describe("KosselX submission package", () => {
  it("writes only review artifacts from exact manifest bytes and a fresh static report", () => {
    const product = starterProduct();
    product.name = `Data "export" & review`;
    product.description = `A tool with a literal <script src="https://example.invalid/injected.js"></script>.`;
    product.links = { website: "https://example.invalid/external" };
    const originalManifest = `\uFEFF${JSON.stringify(product, null, 3)}\r\n`;
    put(MANIFEST, originalManifest);
    put("README.md", "# Demo\n\nData export\n\n## Installation\nInstallation instructions.\n");
    put("private-source.js", "/* source must not be copied */\n");
    put("start.test.js", "throw new Error('Do not run this project file');\n");
    put("package.json", '{"scripts":{"postinstall":"node start.test.js"}}');

    const initial = spawnSync(process.execPath, [CLI, "verify", project, "--out", "-"], { encoding: "utf8" });
    expect(initial.status).toBe(0);
    const forged = JSON.parse(initial.stdout) as VerificationReport;
    forged.timestamp = "2001-01-01T00:00:00Z";
    forged.checks[0] = { ...forged.checks[0], status: "PASS", summary: "Forged functional success" };
    const existingReport = JSON.stringify(forged);
    put(REPORT, existingReport);

    const result = spawnSync(process.execPath, [CLI, "submit"], { cwd: project, encoding: "utf8" });
    expect(result.status, result.stderr).toBe(0);
    expect(readdirSync(output).sort()).toEqual([
      "README.md", "kosselx-manifest-valid.json", "kosselx-manifest-valid.svg", REPORT, MANIFEST, PREVIEW,
    ]);
    const manifestBytes = readFileSync(join(output, MANIFEST));
    const reportBytes = readFileSync(join(output, REPORT));
    expect(manifestBytes.toString()).toBe(originalManifest);
    expect(readFileSync(join(project, REPORT), "utf8")).toBe(existingReport);
    const report = JSON.parse(reportBytes.toString()) as VerificationReport;
    expect(validateReport(report).ok).toBe(true);
    expect(report).toMatchObject({
      productId: product.id, productVersion: product.version, origin: "local-self-inspection",
    });
    expect(report.timestamp).not.toBe(forged.timestamp);
    expect(report.checks[0]).toMatchObject({ id: "functional-evidence", status: "NOT_TESTED" });
    expect(report.checks.find(({ id }) => id === "installability")?.status).toBe("PASS");

    const readme = readFileSync(join(output, "README.md"), "utf8");
    expect(readme).toContain("[![KosselX Manifest Valid](./kosselx-manifest-valid.svg)](./kosselx-manifest-valid.json)");
    expect(readme).toContain("Keep this package local");
    const evidence = JSON.parse(readFileSync(join(output, "kosselx-manifest-valid.json"), "utf8"));
    expect(evidence).toMatchObject({
      badge: "manifest-valid", productId: product.id,
      manifestSha256: createHash("sha256").update(manifestBytes).digest("hex"),
      reportSha256: createHash("sha256").update(reportBytes).digest("hex"),
    });
    const preview = readFileSync(join(output, PREVIEW), "utf8");
    expect(preview).toContain("Pending human review");
    expect(preview).toContain("Functional evidence</strong> (NOT_TESTED)");
    expect(preview).toContain("Data &quot;export&quot; &amp; review");
    expect(preview).toContain("&lt;script src=&quot;https://example.invalid/injected.js&quot;&gt;&lt;/script&gt;");
    expect(preview).not.toContain("<script");
    expect(preview).not.toContain("https://example.invalid/external");
    expect(preview).toContain("default-src 'none'");
  });

  it("does not export or print credentials in the scanned source tree", () => {
    put(MANIFEST, JSON.stringify(starterProduct()));
    put(".env.local", `SYNTHETIC_TOKEN=${SECRET}\n`);
    const result = submit();
    expect(result.code).toBe(1);
    expect(result.stderr).toContain("Local verification failed");
    expect(result.stdout + result.stderr).not.toContain(SECRET);
    expect(result.stdout + result.stderr).not.toContain(".env.local");
    expect(existsSync(output)).toBe(false);
  });

  it.each(["plain", "escaped", "percent-encoded", "shadowed", "beyond-source-scan-limit"])(
    "does not export or print a %s manifest credential",
    (variant) => {
      const manifest = starterProduct();
      manifest.description = `Credential fixture ${SECRET}.`;
      let raw = JSON.stringify(manifest);
      if (variant === "escaped") raw = raw.replace(SECRET, `\\u0067${SECRET.slice(1)}`);
      if (variant === "percent-encoded") raw = raw.replace(SECRET, `%67${SECRET.slice(1)}`);
      if (variant === "shadowed") {
        raw = `{"description":"\\u0067${SECRET.slice(1)}",${JSON.stringify(starterProduct()).slice(1)}`;
      }
      if (variant === "beyond-source-scan-limit") raw = `${" ".repeat(97 * 1024)}${raw}`;
      put(MANIFEST, raw);
      const result = submit();
      expect(result.code).toBe(1);
      expect(result.stderr).toContain("The manifest matched a known credential pattern");
      expect(result.stdout + result.stderr).not.toContain(SECRET.slice(1));
      expect(existsSync(output)).toBe(false);
    },
  );

  it("rejects invalid, oversized and linked manifest inputs before creating a directory", () => {
    expect(submit().code).toBe(1);
    put(MANIFEST, "{ invalid json }");
    expect(submit().code).toBe(1);
    put(MANIFEST, `${JSON.stringify(starterProduct())}${" ".repeat(256 * 1024)}`);
    expect(submit().code).toBe(1);
    rmSync(join(project, MANIFEST));

    const outside = join(workspace, "outside.json");
    writeFileSync(outside, JSON.stringify(starterProduct()));
    symlinkSync(outside, join(project, MANIFEST));
    expect(submit().code).toBe(1);
    rmSync(join(project, MANIFEST));
    linkSync(outside, join(project, MANIFEST));
    expect(submit().code).toBe(1);
    expect(existsSync(output)).toBe(false);
  });

  it("refuses existing, linked and traversing outputs and can retry with a fresh name", () => {
    put(MANIFEST, JSON.stringify(starterProduct()));
    const outside = join(workspace, "outside");
    mkdirSync(outside);
    expect(submit("--out", "../outside").code).toBe(2);
    expect(submit("--out", outside).code).toBe(2);
    expect(submit("--input", REPORT).code).toBe(2);
    symlinkSync(outside, output, "dir");
    expect(submit().code).toBe(1);
    expect(readdirSync(outside)).toEqual([]);

    mkdirSync(join(project, "interrupted"));
    put("interrupted/kosselx.json", "existing artifact");
    expect(submit("--out", "interrupted").code).toBe(1);
    expect(readFileSync(join(project, "interrupted", MANIFEST), "utf8")).toBe("existing artifact");
    expect(existsSync(join(project, "interrupted", "README.md"))).toBe(false);
    expect(submit("--out", "retry-draft").code).toBe(0);
    const retriedManifest = join(project, "retry-draft", MANIFEST);
    const previous = readFileSync(retriedManifest, "utf8");
    put(MANIFEST, JSON.stringify({ ...starterProduct(), description: "Updated project description." }));
    expect(submit("--out", "retry-draft").code).toBe(1);
    expect(readFileSync(retriedManifest, "utf8")).toBe(previous);
    expect(submit("--out", "new-draft").code).toBe(0);
    expect(readFileSync(join(project, "new-draft", MANIFEST), "utf8")).toContain("Updated project description.");
  });
});
