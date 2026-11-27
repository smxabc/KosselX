import { posix } from "node:path";
import type { Product, VerificationReport } from "@kosselx/protocol";
import type { SafeFiles } from "./safe-files.js";

export const MANIFEST_NAME = "kosselx.json";
export const REPORT_NAME = "kosselx-report.json";
export const MAX_JSON_BYTES = 256 * 1024;

const MAX_DEPTH = 5;
const MAX_ENTRIES = 2_000;
const MAX_TEXT_FILES = 300;
const MAX_TEXT_BYTES = 96 * 1024;
const MAX_SCAN_BYTES = 4 * 1024 * 1024;
const EXCLUDED_DIRECTORIES = new Set([
  ".git", ".next", ".nuxt", ".turbo", ".venv", "build", "coverage", "dist",
  "node_modules", "target", "vendor", "venv",
]);
const TEXT_EXTENSION = /\.(?:c|cc|cpp|cs|css|go|h|hpp|html?|ini|java|[cm]?js|json|jsx|kt|lock|md|mdx|php|plist|py|rb|rs|rst|sh|sql|svelte|swift|toml|[cm]?ts|tsx|txt|vue|xml|ya?ml|zsh)$/iu;
const SOURCE_EXTENSION = /\.(?:c|cc|cpp|cs|go|java|[cm]?js|jsx|kt|php|py|rb|rs|svelte|swift|[cm]?ts|tsx|vue)$/iu;
const README = /^readme(?:\.(?:md|mdx|rst|txt))?$/iu;
const LICENSE = /^(?:licen[cs]e|copying|unlicense)(?:[-.][\w.-]+)?$/iu;
const SUPPORT = /^(?:support|contributing|security|changelog)(?:\.(?:md|mdx|rst|txt))?$/iu;
const ENV_FILE = /^\.env(?:\.[\w.-]+)?$/iu;
const TEST_FILE = /(?:^test_.*\.py$|_test\.(?:go|py|rb)$|\.(?:test|spec)\.[cm]?[jt]sx?$|^(?:(?:vitest|jest|playwright|cypress)\.config\.[cm]?[jt]s|pytest\.ini|tox\.ini|phpunit\.xml(?:\.dist)?))$/iu;
const TEST_DIRECTORIES = new Set(["__tests__", "test", "tests", "spec"]);
const DEPLOY_FILE = /^(?:dockerfile(?:\.[\w.-]+)?|containerfile|(?:docker-)?compose\.ya?ml|render\.ya?ml|vercel\.json|netlify\.toml|fly\.toml|procfile|wrangler\.(?:jsonc?|toml))$/iu;
const DEPENDENCY_FILES = new Map<string, readonly string[]>([
  ["package.json", ["pnpm-lock.yaml", "package-lock.json", "npm-shrinkwrap.json", "yarn.lock", "bun.lock", "bun.lockb"]],
  ["pyproject.toml", ["uv.lock", "poetry.lock", "pdm.lock"]],
  ["pipfile", ["pipfile.lock"]],
  ["requirements.txt", ["requirements.lock"]],
  ["cargo.toml", ["cargo.lock"]],
  ["go.mod", ["go.sum"]],
  ["gemfile", ["gemfile.lock"]],
  ["composer.json", ["composer.lock"]],
]);
const LOCKFILES = new Set(Array.from(DEPENDENCY_FILES.values()).flat());

const CREDENTIAL_PATTERNS: ReadonlyArray<[string, RegExp]> = [
  ["private-key", /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----/u],
  ["aws-access-key", /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/u],
  ["github-token", /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})\b/u],
  ["openai-key", /\bsk-(?:(?:proj|svcacct|admin)-)?[A-Za-z0-9_-]{20,}/u],
  ["slack-token", /\bxox[abprs]-[A-Za-z0-9-]{12,}/u],
  ["stripe-secret", /\b(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{16,}\b/u],
  ["google-api-key", /\bAIza[A-Za-z0-9_-]{35}\b/u],
  ["npm-token", /\bnpm_[A-Za-z0-9]{36}\b/u],
];

type Check = VerificationReport["checks"][number];
type State = Pick<Check, "status" | "summary" | "evidenceRefs">;
type Inspection = {
  readme: string | null;
  source: boolean;
  tests: boolean;
  license: boolean;
  support: boolean;
  deployment: boolean;
  dependencyFiles: Set<string>;
  credentials: Set<string>;
  textFiles: number;
  incomplete: boolean;
};

export const DIMENSION_LABELS = {
  "functional-evidence": "Functional evidence",
  "documentation": "Documentation",
  "installability": "Installability",
  "maintainability": "Maintainability",
  "dependency-transparency": "Dependency transparency",
  "licensing-transparency": "Licensing transparency",
  "security-evidence": "Security-related evidence",
  "deployment-requirements": "Deployment requirements",
  "accessibility-evidence": "Accessibility evidence",
  "support-maintenance": "Support and maintenance",
} as const;

type DimensionId = keyof typeof DIMENSION_LABELS;
type States = Record<string, State>;

const STATES = {
  functional: { status: "NOT_TESTED", summary: "No functional test was executed.", evidenceRefs: [] },
  noReadme: { status: "NOT_TESTED", summary: "A readable, non-empty root README was unavailable.", evidenceRefs: [] },
  readme: { status: "PASS", summary: "A readable root README was found.", evidenceRefs: ["file-readme"] },
  readmeMatched: { status: "PASS", summary: "The README mentions all capability identifiers declared by the manifest.", evidenceRefs: ["file-readme", "metadata-capabilities"] },
  readmePartial: { status: "WARN", summary: "Some declared capability identifiers were not found in the README.", evidenceRefs: ["file-readme", "metadata-capabilities"] },
  install: { status: "PASS", summary: "Installation guidance was found. Installation was not attempted.", evidenceRefs: ["file-readme", "docs-installation"] },
  noInstall: { status: "NOT_TESTED", summary: "Installation guidance was unavailable within the inspection scope.", evidenceRefs: [] },
  sourceAndTests: { status: "PASS", summary: "Source files and test files or configuration were found.", evidenceRefs: ["structure-source", "structure-tests"] },
  sourceOnly: { status: "WARN", summary: "Source files were found. Test files or configuration were unavailable.", evidenceRefs: ["structure-source"] },
  testsOnly: { status: "WARN", summary: "Test files or configuration were found. Source structure was unavailable.", evidenceRefs: ["structure-tests"] },
  noSource: { status: "NOT_TESTED", summary: "Source structure and test configuration were unavailable.", evidenceRefs: [] },
  dependencies: { status: "PASS", summary: "Recognized dependency declarations and corresponding lockfiles were found.", evidenceRefs: ["file-dependency-manifest", "file-lockfile"] },
  noLock: { status: "WARN", summary: "At least one recognized dependency declaration lacked a corresponding lockfile in the inspection scope.", evidenceRefs: ["file-dependency-manifest"] },
  lockOnly: { status: "WARN", summary: "A lockfile was found without a corresponding recognized dependency declaration.", evidenceRefs: ["file-lockfile"] },
  noDependencies: { status: "NOT_TESTED", summary: "Recognized dependency declarations and lockfiles were unavailable.", evidenceRefs: [] },
  license: { status: "PASS", summary: "A readable file with a recognized license filename was found.", evidenceRefs: ["file-license"] },
  noLicense: { status: "NOT_TESTED", summary: "A readable license text file was unavailable.", evidenceRefs: [] },
  credentials: { status: "FAIL", summary: "The bounded text scan matched at least one known credential pattern.", evidenceRefs: ["scan-known-credentials"] },
  scanClean: { status: "PASS", summary: "No known credential pattern matched the inspected text.", evidenceRefs: ["scan-known-credentials"] },
  scanPartial: { status: "WARN", summary: "No known credential pattern matched. Some files or entries could not be inspected.", evidenceRefs: ["scan-known-credentials"] },
  noScan: { status: "NOT_TESTED", summary: "No eligible text files were available for the known credential scan.", evidenceRefs: [] },
  deployFile: { status: "PASS", summary: "Deployment configuration or a deployment workflow was found.", evidenceRefs: ["file-deployment-config"] },
  deployDocs: { status: "PASS", summary: "Deployment guidance was found in the README.", evidenceRefs: ["file-readme", "docs-deployment"] },
  noDeploy: { status: "NOT_TESTED", summary: "Deployment configuration and guidance were unavailable.", evidenceRefs: [] },
  accessibility: { status: "PASS", summary: "Accessibility documentation was found. Accessibility was not evaluated.", evidenceRefs: ["file-readme", "docs-accessibility"] },
  noAccessibility: { status: "NOT_TESTED", summary: "Accessibility documentation and functional evidence were unavailable.", evidenceRefs: [] },
  support: { status: "PASS", summary: "Support or maintenance documentation was found.", evidenceRefs: ["docs-support-maintenance"] },
  noSupport: { status: "NOT_TESTED", summary: "Support and maintenance documentation was unavailable.", evidenceRefs: [] },
} satisfies States;

export const KNOWN_SUMMARIES = new Set(Object.values(STATES).map((state) => state.summary));
export const KNOWN_EVIDENCE_REFS = new Set([
  ...Object.values(STATES).flatMap((state) => state.evidenceRefs),
  ...CREDENTIAL_PATTERNS.map(([label]) => `credential-pattern-${label}`),
]);

const DEFAULT_LIMITATIONS = [
  "Local self-inspection with static and metadata checks. No independent verification was performed.",
  "Project code was not executed, dependencies were not installed, and network access was not used.",
  "Filesystem inspection is bounded and limited to recognized UTF-8 text and file structures. It excludes symbolic links, hard links, generated directories and dependency trees.",
  "Credential checks match selected patterns. A passing scan does not establish that credentials are absent or that the software is secure.",
  "Static findings describe documentation or file presence. They do not establish behavior, installability, deployment readiness or accessibility compliance.",
];
const INCOMPLETE_LIMITATION = "The bounded scan skipped at least one entry or reached a scan limit.";
const COMMIT_LIMITATION = "A commit identifier could not be obtained from local Git metadata.";

export const KNOWN_LIMITATIONS = new Set([...DEFAULT_LIMITATIONS, INCOMPLETE_LIMITATION, COMMIT_LIMITATION]);

export function credentialPatternIds(text: string): string[] {
  return CREDENTIAL_PATTERNS.filter(([, pattern]) => pattern.test(text)).map(([label]) => label);
}

function isTextCandidate(filename: string): boolean {
  return TEXT_EXTENSION.test(filename) || README.test(filename) || LICENSE.test(filename) ||
    SUPPORT.test(filename) || DEPLOY_FILE.test(filename) || ENV_FILE.test(filename) ||
    DEPENDENCY_FILES.has(filename.toLowerCase()) || LOCKFILES.has(filename.toLowerCase()) ||
    [".npmrc", ".pypirc", ".netrc"].includes(filename.toLowerCase());
}

function isDependencyDeclaration(filename: string, content: string): boolean {
  if (!DEPENDENCY_FILES.has(filename)) return false;
  if (!filename.endsWith(".json")) return true;
  try {
    const data: unknown = JSON.parse(content);
    return typeof data === "object" && data !== null && !Array.isArray(data);
  } catch {
    return false;
  }
}

function collectEvidence(files: SafeFiles): Inspection {
  const state: Inspection = {
    readme: null, source: false, tests: false, license: false, support: false,
    deployment: false, dependencyFiles: new Set(), credentials: new Set(),
    textFiles: 0, incomplete: false,
  };
  const directories = [{ name: ".", depth: 0 }];
  let entriesLeft = MAX_ENTRIES;
  let bytesLeft = MAX_SCAN_BYTES;
  let readAttempts = 0;
  for (const directory of directories) {
    if (entriesLeft === 0) {
      state.incomplete = true;
      break;
    }
    let listing: ReturnType<SafeFiles["entries"]>;
    try {
      listing = files.entries(directory.name, entriesLeft);
    } catch {
      state.incomplete = true;
      continue;
    }
    entriesLeft -= listing.items.length;
    state.incomplete ||= listing.truncated;

    for (const entry of listing.items.sort((a, b) => a.name.localeCompare(b.name, "en"))) {
      const filename = entry.name.toLowerCase();
      const name = posix.join(directory.name, entry.name);
      if (entry.isDirectory()) {
        if (EXCLUDED_DIRECTORIES.has(filename)) continue;
        if (directory.depth === MAX_DEPTH) {
          state.incomplete = true;
          continue;
        }
        directories.push({ name, depth: directory.depth + 1 });
        continue;
      }
      if (!entry.isFile()) {
        state.incomplete = true;
        continue;
      }
      const rootFile = directory.depth === 0;
      if (rootFile && LOCKFILES.has(filename) && files.hasNonEmptyRegularFile(name)) {
        state.dependencyFiles.add(filename);
      }
      if (!isTextCandidate(entry.name) || filename === REPORT_NAME || filename === "bun.lockb") continue;
      if (readAttempts >= MAX_TEXT_FILES || bytesLeft === 0) {
        state.incomplete = true;
        continue;
      }
      readAttempts += 1;
      const text = files.readText(name, Math.min(MAX_TEXT_BYTES, bytesLeft));
      bytesLeft -= text.bytes;
      if (text.kind !== "text") {
        state.incomplete = true;
        continue;
      }
      state.textFiles += 1;
      for (const match of credentialPatternIds(text.content)) state.credentials.add(match);
      if (text.content.trim() === "") continue;

      if (rootFile && README.test(filename)) state.readme ??= text.content;
      if (rootFile && LICENSE.test(filename)) state.license = true;
      if (rootFile && isDependencyDeclaration(filename, text.content)) {
        state.dependencyFiles.add(filename);
      }
      if (TEST_FILE.test(filename) || directory.name.split("/").some((part) => TEST_DIRECTORIES.has(part))) {
        state.tests = true;
      } else if (SOURCE_EXTENSION.test(filename)) {
        state.source = true;
      }
      if (SUPPORT.test(filename)) state.support = true;
      if (DEPLOY_FILE.test(filename) ||
          (directory.name === ".github/workflows" && /deploy.*\.ya?ml$/iu.test(filename))) {
        state.deployment = true;
      }
    }
  }
  return state;
}

const OBJECT_ID = /^[0-9a-f]{40}(?:[0-9a-f]{24})?$/u;
const GIT_REF = /^refs\/[a-zA-Z0-9_./-]+$/u;

function readCommit(files: SafeFiles): string | null {
  const head = files.readText(".git/HEAD", 2_048);
  if (head.kind !== "text") return null;
  const value = head.content.trim();
  if (OBJECT_ID.test(value)) return value;
  if (!value.startsWith("ref: ")) return null;
  const ref = value.slice(5);
  if (!GIT_REF.test(ref) || ref.split("/").some((part) => part === "" || part.startsWith("."))) {
    return null;
  }
  const loose = files.readText(`.git/${ref}`, 2_048);
  if (loose.kind === "text" && OBJECT_ID.test(loose.content.trim())) return loose.content.trim();
  const packed = files.readText(".git/packed-refs", MAX_JSON_BYTES);
  if (packed.kind !== "text") return null;
  for (const line of packed.content.split(/\r?\n/u)) {
    const [objectId, name] = line.split(" ", 2);
    if (name === ref && objectId && OBJECT_ID.test(objectId)) return objectId;
  }
  return null;
}

function mark(id: DimensionId, state: State, evidenceRefs = state.evidenceRefs): Check {
  return { id, status: state.status, summary: state.summary, evidenceRefs, kind: "static" };
}

function normalizedWords(text: string): string {
  return ` ${text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
}

function documentation(readme: string | null, product: Product): State {
  if (readme === null) return STATES.noReadme;
  if (product.capabilities.length === 0) return STATES.readme;
  const words = normalizedWords(readme);
  return product.capabilities.every(({ id }) => words.includes(normalizedWords(id)))
    ? STATES.readmeMatched : STATES.readmePartial;
}

function dependencies(files: Set<string>): State {
  const declarations = [...files].filter((file) => DEPENDENCY_FILES.has(file));
  if (declarations.length === 0) {
    return [...files].some((file) => LOCKFILES.has(file)) ? STATES.lockOnly : STATES.noDependencies;
  }
  const missingLockfile = declarations.some((file) => !DEPENDENCY_FILES.get(file)?.some((lock) => files.has(lock)));
  return missingLockfile ? STATES.noLock : STATES.dependencies;
}

function maintainability(source: boolean, tests: boolean): State {
  if (source && tests) return STATES.sourceAndTests;
  if (source) return STATES.sourceOnly;
  return tests ? STATES.testsOnly : STATES.noSource;
}

function hasSection(readme: string, headings: RegExp): boolean {
  let matches = false;
  for (const line of readme.split(/\r?\n/u)) {
    const title = /^ {0,3}#{1,6}[ \t]+(.+)$/u.exec(line)?.[1];
    if (title) matches = headings.test(title);
    else if (matches && /[\p{L}\p{N}]/u.test(line)) return true;
  }
  return false;
}

export function inspect(files: SafeFiles, product: Product, toolVersion: string): VerificationReport {
  const found = collectEvidence(files);
  const commit = readCommit(files);
  const readme = found.readme ?? "";
  const installation = hasSection(readme, /^(?:install(?:ation|ing)?|quick[ -]?start|setup|getting started)\b/iu) ||
    /\b(?:npm (?:ci|install)|pnpm install|yarn install|pip install|uv sync|cargo install|go install|bundle install)\b/iu.test(readme);
  const deployment = hasSection(readme, /^(?:deploy(?:ment|ing)?|hosting|production)\b/iu);
  const accessibility = hasSection(readme, /^(?:accessibility|wcag|keyboard navigation)\b/iu);
  const support = hasSection(readme, /^(?:support|maintenance|contributing|reporting issues)\b/iu);
  const security = found.credentials.size > 0 ? STATES.credentials
    : found.textFiles === 0 ? STATES.noScan
    : found.incomplete ? STATES.scanPartial : STATES.scanClean;
  const securityEvidence = [
    ...security.evidenceRefs,
    ...[...found.credentials].sort().map((label) => `credential-pattern-${label}`),
  ];
  return {
    protocolVersion: product.protocolVersion,
    toolVersion,
    productId: product.id,
    productVersion: product.version,
    commit,
    timestamp: new Date().toISOString(),
    environment: { platform: process.platform, node: process.versions.node },
    origin: "local-self-inspection",
    checks: [
      mark("functional-evidence", STATES.functional),
      mark("documentation", documentation(found.readme, product)),
      mark("installability", installation ? STATES.install : STATES.noInstall),
      mark("maintainability", maintainability(found.source, found.tests)),
      mark("dependency-transparency", dependencies(found.dependencyFiles)),
      mark("licensing-transparency", found.license ? STATES.license : STATES.noLicense),
      mark("security-evidence", security, securityEvidence),
      mark("deployment-requirements", found.deployment ? STATES.deployFile : (deployment ? STATES.deployDocs : STATES.noDeploy)),
      mark("accessibility-evidence", accessibility ? STATES.accessibility : STATES.noAccessibility),
      mark("support-maintenance", found.support || support ? STATES.support : STATES.noSupport),
    ],
    limitations: [
      ...DEFAULT_LIMITATIONS,
      ...(found.incomplete ? [INCOMPLETE_LIMITATION] : []),
      ...(commit === null ? [COMMIT_LIMITATION] : []),
    ],
  };
}
