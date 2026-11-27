import {
  existsSync,
  linkSync,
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
import { starterProduct, validateReport, type VerificationReport } from "@kosselx/protocol";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { runCli } from "../packages/verify/src/cli.js";

let workspace: string;
let project: string;
const MANIFEST = "kosselx.json";
const REPORT = "kosselx-report.json";

function invoke(...args: string[]) {
  let stdout = "";
  let stderr = "";
  const code = runCli(args, {
    stdout: { write: (message) => { stdout += message; } },
    stderr: { write: (message) => { stderr += message; } },
  });
  return { code, stdout, stderr };
}

function put(name: string, text: string): void {
  writeFileSync(join(project, name), text, "utf8");
}

function loadReport(name = REPORT): VerificationReport {
  return JSON.parse(readFileSync(join(project, name), "utf8")) as VerificationReport;
}

function check(report: VerificationReport, id: string) {
  return report.checks.find((item) => item.id === id);
}

beforeEach(() => {
  workspace = realpathSync(mkdtempSync(join(tmpdir(), "kosselx-verify-")));
  project = join(workspace, "project");
  mkdirSync(project);
});

afterEach(() => {
  rmSync(workspace, { recursive: true, force: true });
});

describe("KosselX Verify", () => {
  it("initializes and validates a starter once without overwriting it", () => {
    expect(invoke("init", project).code).toBe(0);
    const manifest = readFileSync(join(project, MANIFEST), "utf8");
    expect(invoke("validate", project).code).toBe(0);
    expect(invoke("init", project).code).toBe(1);
    expect(readFileSync(join(project, MANIFEST), "utf8")).toBe(manifest);
  });

  it("produces a schema-valid report for all ten dimensions without running project scripts", () => {
    invoke("init", project);
    put("README.md", [
      "# Example product",
      "It documents data export.",
      "## Installation",
      "Run pnpm install.",
      "## Accessibility",
      "The interface documents keyboard navigation.",
      "## Support",
      "Use a project issue to request help.",
    ].join("\n"));
    put("LICENSE", "Example license fixture.");
    put("Dockerfile", "FROM scratch\n");
    put("package.json", JSON.stringify({
      scripts: { test: "node test.js", postinstall: "node test.js" },
    }));
    put("pnpm-lock.yaml", "lockfileVersion: '9.0'\n");
    put("src.ts", "export const example = 1;\n");
    put("some.test.js", "throw new Error('project code was executed');\n");
    put("test.js", "require('node:fs').writeFileSync('ran-project-script', 'unexpected');\n");
    mkdirSync(join(project, ".git", "refs", "heads"), { recursive: true });
    put(".git/HEAD", "ref: refs/heads/main\n");
    const sha = "0123456789".repeat(4);
    put(".git/refs/heads/main", `${sha}\n`);

    expect(invoke("verify", project).code).toBe(0);
    expect(existsSync(join(project, "ran-project-script"))).toBe(false);
    const report = loadReport();
    expect(validateReport(report)).toEqual({ ok: true, errors: [] });
    expect(report).toMatchObject({
      origin: "local-self-inspection", commit: sha, productId: starterProduct().id,
    });
    expect(report.checks).toHaveLength(10);
    expect(report.checks.every((item) => item.kind === "static")).toBe(true);
    expect(check(report, "functional-evidence")).toMatchObject({ status: "NOT_TESTED" });
    for (const item of report.checks.filter(({ id }) => id !== "functional-evidence")) {
      expect(item.status).toBe("PASS");
    }
    expect(invoke("report", project).stdout).toContain("NOT_TESTED  Functional evidence");
  });

  it("returns NOT_TESTED for unavailable dimensions without substituting manifest claims", () => {
    const manifest = starterProduct();
    manifest.evidence = [{
      id: "developer-run", kind: "developer-functional", summary: "A developer says it works.", artifact: "test-log",
    }];
    put(MANIFEST, JSON.stringify(manifest));
    const result = invoke("verify", project, "--out", "-");
    expect(result.code).toBe(0);
    const report = JSON.parse(result.stdout) as VerificationReport;
    expect(report.commit).toBeNull();
    expect(check(report, "documentation")?.status).toBe("NOT_TESTED");
    expect(check(report, "maintainability")?.status).toBe("NOT_TESTED");
    expect(check(report, "functional-evidence")?.status).toBe("NOT_TESTED");
    expect(result.stdout).not.toContain("test-log");
    expect(existsSync(join(project, REPORT))).toBe(false);
  });

  it("flags synthetic credential patterns without repeating matched values or paths", () => {
    invoke("init", project);
    const fixture = `ghp_${"A".repeat(40)}`;
    put(".env.local", `GITHUB_TOKEN=${fixture}\n`);
    const result = invoke("verify", project, "--out", "test-report.json");
    const rawReport = readFileSync(join(project, "test-report.json"), "utf8");
    expect(result.code).toBe(1);
    expect(check(loadReport("test-report.json"), "security-evidence")).toMatchObject({
      status: "FAIL",
      evidenceRefs: expect.arrayContaining(["credential-pattern-github-token"]),
    });
    const rendered = invoke("report", project, "--input", "test-report.json");
    expect(rendered.stdout).toContain("FAIL  Security-related evidence");
    const visibleOutput = rawReport + result.stdout + result.stderr + rendered.stdout + rendered.stderr;
    expect(visibleOutput).not.toContain(fixture);
    expect(visibleOutput).not.toContain(".env.local");
    expect(visibleOutput).not.toContain(workspace);
  });

  it("redacts errors and repository-controlled summaries in untrusted JSON", () => {
    const fixture = "private-value-from-project";
    put(MANIFEST, JSON.stringify({ [fixture]: "/tmp/private-file.txt" }));
    const invalid = invoke("validate", project);
    expect(invalid.code).toBe(1);
    expect(invalid.stderr).not.toContain(fixture);
    expect(invalid.stderr).not.toContain("/tmp");

    put(MANIFEST, JSON.stringify(starterProduct()));
    expect(invoke("verify", project).code).toBe(0);
    const report = loadReport();
    report.checks[0].summary = fixture;
    report.checks[0].evidenceRefs = [fixture];
    report.limitations.push(fixture);
    put(REPORT, JSON.stringify(report));
    const result = invoke("report", project);
    expect(result.code).toBe(0);
    expect(result.stdout).not.toContain(fixture);

    report.checks[0].status = "PASS";
    put(REPORT, JSON.stringify(report));
    expect(invoke("report", project).stdout).not.toContain("PASS  Functional evidence");
  });

  it("keeps empty documentation and a malformed dependency declaration out of positive results", () => {
    invoke("init", project);
    put("README.md", "# Data export\n\n## Installation\n\n## Accessibility\n\n## Support\n\n");
    put("package.json", "{ invalid JSON }");
    put("package-lock.json", " ");
    const result = invoke("verify", project, "--out", "-");
    const report = JSON.parse(result.stdout) as VerificationReport;
    for (const dimension of ["installability", "accessibility-evidence", "support-maintenance"]) {
      expect(check(report, dimension)?.status).toBe("NOT_TESTED");
    }
    expect(check(report, "dependency-transparency")?.status).toBe("WARN");
  });

  it("rejects traversal and directory aliases without disclosing target paths", () => {
    const outside = join(workspace, "outside");
    mkdirSync(outside);
    const alias = join(workspace, "alias");
    symlinkSync(project, alias, "dir");
    expect(invoke("init", alias).code).toBe(1);
    expect(invoke("init", `${outside}/../project`).code).toBe(1);
    expect(existsSync(join(project, MANIFEST))).toBe(false);
    invoke("init", project);
    const result = invoke("verify", project, "--out", "../outside/sensitive.json");
    expect(result.code).toBe(2);
    expect(result.stderr).not.toContain("sensitive.json");
    expect(invoke("report", project, "--input", join(outside, "sensitive.json")).code).toBe(2);
    expect(existsSync(join(outside, "sensitive.json"))).toBe(false);
  });

  it("refuses linked manifest and output paths and preserves pre-existing outputs", () => {
    const outside = join(workspace, "protected.json");
    const original = JSON.stringify(starterProduct());
    writeFileSync(outside, original);
    symlinkSync(outside, join(project, MANIFEST));
    expect(invoke("validate", project).code).toBe(1);
    expect(invoke("init", project).code).toBe(1);
    expect(readFileSync(outside, "utf8")).toBe(original);

    const second = join(workspace, "second");
    mkdirSync(second);
    invoke("init", second);
    symlinkSync(outside, join(second, REPORT));
    expect(invoke("verify", second).code).toBe(1);
    expect(invoke("report", second).code).toBe(1);
    expect(readFileSync(outside, "utf8")).toBe(original);
    expect(invoke("verify", second, "--out", "another-report.json").code).toBe(0);
    const report = readFileSync(join(second, "another-report.json"), "utf8");
    expect(invoke("verify", second, "--out", "another-report.json").code).toBe(1);
    expect(readFileSync(join(second, "another-report.json"), "utf8")).toBe(report);
  });

  it("bounds scanning and skips links to external text and Git metadata", () => {
    invoke("init", project);
    const outside = join(workspace, "outside");
    mkdirSync(outside);
    const external = join(outside, "fixture.env");
    writeFileSync(external, `ghp_${"B".repeat(40)}\n`);
    symlinkSync(outside, join(project, "linked-dir"), "dir");
    symlinkSync(external, join(project, ".env.symlink"));
    linkSync(external, join(project, ".env.hardlink"));
    writeFileSync(join(outside, "HEAD"), `${"b".repeat(40)}\n`);
    symlinkSync(outside, join(project, ".git"), "dir");
    put("large.txt", `ghp_${"C".repeat(40)}\n${"X".repeat(97 * 1024)}`);
    const result = invoke("verify", project, "--out", "-");
    expect(result.code).toBe(0);
    const report = JSON.parse(result.stdout) as VerificationReport;
    expect(check(report, "security-evidence")).toMatchObject({ status: "WARN" });
    expect(report.commit).toBeNull();
    expect(result.stdout).not.toContain("credential-pattern-github-token");
    expect(report.limitations.some((line) => line.includes("scan limit"))).toBe(true);
  });

  it("reads packed Git references without following worktree pointer files", () => {
    invoke("init", project);
    const packed = join(project, ".git");
    mkdirSync(packed);
    put(".git/HEAD", "ref: refs/heads/main\n");
    const sha = "b".repeat(64);
    put(".git/packed-refs", `# pack-refs with: peeled\n${sha} refs/heads/main\n`);
    const result = invoke("verify", project, "--out", "-");
    expect(result.code).toBe(0);
    expect((JSON.parse(result.stdout) as VerificationReport).commit).toBe(sha);

    const second = join(workspace, "linked-worktree");
    mkdirSync(second);
    invoke("init", second);
    writeFileSync(join(second, ".git"), `gitdir: ${packed}\n`);
    const linked = invoke("verify", second, "--out", "-");
    expect(linked.code).toBe(0);
    expect((JSON.parse(linked.stdout) as VerificationReport).commit).toBeNull();
  });
});
