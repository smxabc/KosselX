import { starterProduct, validateProduct, validateReport, type Product, type VerificationReport } from "@kosselx/protocol";
import manifest from "../package.json" with { type: "json" };
import {
  credentialPatternIds,
  DIMENSION_LABELS,
  inspect,
  KNOWN_EVIDENCE_REFS,
  KNOWN_LIMITATIONS,
  KNOWN_SUMMARIES,
  MANIFEST_NAME,
  MAX_JSON_BYTES,
  REPORT_NAME,
} from "./inspection.js";
import { isJsonBasename, SafeFiles } from "./safe-files.js";

const HELP = `KosselX Verify

Usage
  kosselx init [project-directory]
  kosselx validate [project-directory]
  kosselx verify [project-directory] [--out report-name.json|-]
  kosselx report [project-directory] [--input report-name.json]

The current directory is the default. Verify creates kosselx-report.json, or
writes JSON to stdout with --out -. Output files are created exclusively.
`;
type Command = "init" | "validate" | "verify" | "report";
type IO = { stdout: { write(message: string): unknown }; stderr: { write(message: string): unknown } };

type Arguments = { command: Command; directory: string; reportName: string };
const MANIFEST_FIELDS = new Set([...Object.keys(starterProduct()), "links"]);

function parseArguments(args: readonly string[]): Arguments | null {
  const [command, ...rest] = args;
  if (command !== "init" && command !== "validate" && command !== "verify" && command !== "report") return null;
  const reportFlag = command === "verify" ? "--out" : (command === "report" ? "--input" : null);
  let directory = ".";
  let reportName = REPORT_NAME;
  let sawDirectory = false;
  let sawReport = false;
  for (let index = 0; index < rest.length; index += 1) {
    const argument = rest[index];
    if (argument === reportFlag && !sawReport) {
      const value = rest[++index];
      if (value === undefined || !(isJsonBasename(value) || (command === "verify" && value === "-"))) {
        return null;
      }
      reportName = value;
      sawReport = true;
    } else if (!sawDirectory && argument && !argument.startsWith("-")) {
      directory = argument;
      sawDirectory = true;
    } else {
      return null;
    }
  }
  return { command, directory, reportName };
}

function readJson(files: SafeFiles, filename: string): unknown {
  const file = files.readText(filename, MAX_JSON_BYTES);
  if (file.kind !== "text") throw new Error("Inaccessible JSON.");
  return JSON.parse(file.content) as unknown;
}

function validationMessage(errors: string[]): string {
  const fields = new Set<string>();
  for (const error of errors) {
    const field = /^\/([a-zA-Z][a-zA-Z0-9]*)(?=[/ ]|$)/u.exec(error)?.[1];
    if (field && MANIFEST_FIELDS.has(field)) fields.add(field);
  }
  const details = fields.size > 0 ? ` Review the fields ${[...fields].sort().join(", ")}.` : "";
  return `The manifest failed protocol validation (${errors.length} issues).${details}`;
}

function renderReport(report: VerificationReport): string {
  const lines = ["KosselX verification report", "Origin: local self-inspection (unsigned)", ""];
  for (const check of report.checks) {
    if ((check.kind !== "static" && check.kind !== "metadata") ||
        !Object.hasOwn(DIMENSION_LABELS, check.id) ||
        (check.id === "functional-evidence" && check.status !== "NOT_TESTED")) continue;
    const label = DIMENSION_LABELS[check.id as keyof typeof DIMENSION_LABELS];
    const summary = KNOWN_SUMMARIES.has(check.summary) ? check.summary : "Summary omitted.";
    const evidence = check.evidenceRefs.filter((ref) => KNOWN_EVIDENCE_REFS.has(ref));
    lines.push(`${check.status}  ${label}`, `  ${summary}`);
    if (evidence.length > 0) lines.push(`  Evidence: ${evidence.join(", ")}`);
  }
  lines.push("", "Limitations");
  for (const limitation of report.limitations) {
    if (KNOWN_LIMITATIONS.has(limitation)) lines.push(`- ${limitation}`);
  }
  return `${lines.join("\n")}\n`;
}

export function runCli(args: readonly string[], io: IO = process): number {
  function fail(message: string, code = 1): number {
    io.stderr.write(`${message}\n`);
    return code;
  }

  if (args.length === 0 || (args.length === 1 && (args[0] === "--help" || args[0] === "-h"))) {
    io.stdout.write(HELP);
    return 0;
  }
  if (args.length === 1 && (args[0] === "--version" || args[0] === "-v")) {
    io.stdout.write(`${manifest.version}\n`);
    return 0;
  }
  const options = parseArguments(args);
  if (!options) return fail("Invalid arguments. Run kosselx --help.", 2);

  let files: SafeFiles;
  try {
    files = new SafeFiles(options.directory);
  } catch {
    return fail("A safe project directory could not be opened.");
  }

  if (options.command === "init") {
    try {
      files.createJson(MANIFEST_NAME, starterProduct());
    } catch {
      return fail("Could not create the manifest. The output must be a new file in the project directory.");
    }
    io.stdout.write("Created the starter manifest kosselx.json. Review its example disclosures before use.\n");
    return 0;
  }

  if (options.command === "report") {
    try {
      const report = readJson(files, options.reportName);
      if (!validateReport(report).ok) return fail("The verification report does not match the protocol schema.");
      io.stdout.write(renderReport(report as VerificationReport));
      return 0;
    } catch {
      return fail("The verification report must be readable, regular UTF-8 JSON within the project directory.");
    }
  }

  let product: Product;
  try {
    const value = readJson(files, MANIFEST_NAME);
    const result = validateProduct(value);
    if (!result.ok) return fail(validationMessage(result.errors));
    product = value as Product;
  } catch {
    return fail("The manifest must be readable, regular UTF-8 JSON within the project directory.");
  }
  if (options.command === "validate") {
    io.stdout.write("The manifest passed protocol validation.\n");
    return 0;
  }
  // Identifiers are the only project-provided strings written to the generated report.
  if (credentialPatternIds(product.id).length > 0 || credentialPatternIds(product.version).length > 0) {
    return fail("A report identifier matched a known credential pattern. Review the manifest.");
  }

  try {
    const report = inspect(files, product, manifest.version);
    if (!validateReport(report).ok) return fail("The generated report could not be validated.");
    if (options.reportName === "-") {
      io.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
    } else {
      files.createJson(options.reportName, report);
      io.stdout.write("Created a local verification report.\n");
    }
    return report.checks.some(({ status }) => status === "FAIL") ? 1 : 0;
  } catch {
    return fail("Could not create the verification report. File output requires a new file in the project directory.");
  }
}
