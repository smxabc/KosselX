import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import { validateProduct, type Product } from "@kosselx/protocol";
import { z } from "zod";
import {
  credentialPatternIds,
  MANIFEST_NAME,
  MAX_JSON_BYTES,
} from "../packages/verify/src/inspection.js";
import { SafeFiles } from "../packages/verify/src/safe-files.js";
import { readCatalog, root } from "./catalog-lib.js";

const BADGES = {
  "manifest-valid": {
    label: "Manifest Valid",
    description: "A local manifest passed KosselX protocol validation.",
    width: 110,
  },
  listed: {
    label: "Listed",
    description: "The manifest matches a reviewed entry in the local KosselX catalog.",
    width: 59,
  },
  "self-tested": {
    label: "Self-Tested",
    description: "A reviewed developer test was run for the named capability. See the evidence reference for scope.",
  },
} as const;

const HELP = `KosselX local badges

Usage
  pnpm badges manifest-valid <project-directory> <new-output-directory>
  pnpm badges listed <catalog-product-id> <new-output-directory>
  pnpm badges self-tested <catalog-product-id> <new-output-directory> --capability <capability-id>
`;

type Badge = keyof typeof BADGES;
type IO = { stdout: { write(message: string): unknown }; stderr: { write(message: string): unknown } };
type ListingApproval = ReturnType<typeof readCatalog>["approvals"][number];
type EvidenceApproval = ReturnType<typeof readCatalog>["evidenceReviews"][number];
type Selection = {
  product: Product;
  manifestSha256: string;
  catalogScope?: ListingApproval["scope"];
  evidence?: EvidenceApproval;
};
type Presentation = { label: string; description: string; width: number };
const functionalResult = z.object({
  productId: z.string(),
  productVersion: z.string(),
  capability: z.string(),
  kind: z.literal("developer-functional"),
  origin: z.string().trim().min(1).max(256),
  status: z.literal("PASS"),
  checks: z.array(z.string().trim().min(1).max(1_000)).min(1).max(64),
});

function isIdentifier(id: string): boolean {
  return id.length <= 64 && /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/u.test(id);
}

function readManifest(directory: string): Selection {
  const file = new SafeFiles(directory).readText(MANIFEST_NAME, MAX_JSON_BYTES);
  if (file.kind !== "text") throw new Error("Unreadable manifest.");
  const value: unknown = JSON.parse(file.content);
  if (!validateProduct(value).ok) throw new Error("Invalid manifest.");
  return {
    product: value as Product,
    manifestSha256: createHash("sha256").update(file.raw).digest("hex"),
  };
}

function isApprovedPass(files: SafeFiles, evidence: EvidenceApproval): boolean {
  try {
    const file = files.readText(`catalog/${evidence.artifact}`, MAX_JSON_BYTES);
    if (file.kind !== "text" || createHash("sha256").update(file.raw).digest("hex") !== evidence.sha256) {
      return false;
    }
    const result = functionalResult.safeParse(JSON.parse(file.content));
    return result.success && result.data.productId === evidence.productId &&
      result.data.productVersion === evidence.productVersion && result.data.capability === evidence.capabilityId;
  } catch {
    return false;
  }
}

function readListed(id: string, checkout: string, capabilityId?: string): Selection {
  if (!isIdentifier(id)) throw new Error("Invalid catalog identifier.");
  const { products, approvals, evidenceReviews } = readCatalog(checkout);
  const product = products.find((entry) => entry.id === id);
  const approval = approvals.find((entry) => entry.id === id);
  if (!product || !approval) throw new Error("Missing review.");
  const selection = { product, manifestSha256: approval.sha256, catalogScope: approval.scope };
  if (capabilityId === undefined) return selection;

  const capability = product.capabilities.find((item) => item.id === capabilityId && item.status === "supported");
  if (!capability) throw new Error("Missing supported capability.");
  const files = new SafeFiles(checkout);
  const evidence = evidenceReviews.find((record) =>
    record.productId === product.id && record.productVersion === product.version &&
    record.capabilityId === capabilityId && capability.evidenceRefs.includes(record.evidenceId) &&
    product.evidence.some((item) =>
      item.id === record.evidenceId && item.kind === "developer-functional" && item.artifact === record.artifact) &&
    isApprovedPass(files, record),
  );
  if (!evidence) throw new Error("Missing functional review.");
  return { ...selection, evidence };
}

function presentation(badge: Badge, { evidence, catalogScope }: Selection): Presentation {
  if (badge !== "self-tested") return BADGES[badge];
  if (!evidence) throw new Error("Missing functional review.");
  const scope = catalogScope === "fictional-demo" ? " fixture" : "";
  const label = `Self-Tested · ${evidence.capabilityId}${scope}`;
  return { label, description: BADGES[badge].description, width: 20 + label.length * 8 };
}

function renderSvg({ label, description, width }: Presentation): string {
  const brandWidth = 69;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${brandWidth + width}" height="24" role="img" aria-labelledby="title detail">
  <title id="title">KosselX ${label}</title>
  <desc id="detail">${description}</desc>
  <rect width="${brandWidth + width}" height="24" rx="4" fill="#294943"/>
  <path d="M4 0h${brandWidth - 4}v24H4a4 4 0 0 1-4-4V4a4 4 0 0 1 4-4Z" fill="#23282e"/>
  <g fill="#fff" font-family="system-ui, sans-serif" font-size="12" text-anchor="middle">
    <text x="${brandWidth / 2}" y="16" font-weight="600">KosselX</text>
    <text x="${brandWidth + width / 2}" y="16">${label}</text>
  </g>
</svg>
`;
}

export function runBadgeCli(
  args: readonly string[],
  io: IO = process,
  checkout = root,
): number {
  const [badge, source, target, flag, capabilityId] = args;
  if (args.length === 0 || (args.length === 1 && (badge === "--help" || badge === "-h"))) {
    io.stdout.write(HELP);
    return 0;
  }
  if (!source || !target || (badge !== "manifest-valid" && badge !== "listed" && badge !== "self-tested")) {
    io.stderr.write("Invalid arguments. Run pnpm badges --help.\n");
    return 2;
  }
  if (badge === "self-tested"
    ? args.length !== 5 || flag !== "--capability" || !capabilityId || !isIdentifier(capabilityId)
    : args.length !== 3) {
    io.stderr.write("Invalid arguments. Self-Tested requires an explicit --capability ID. Run pnpm badges --help.\n");
    return 2;
  }

  let selection: Selection;
  try {
    selection = badge === "manifest-valid" ? readManifest(source) : readListed(source, checkout, capabilityId);
  } catch {
    const errors: Record<Badge, string> = {
      "manifest-valid": "A readable, schema-valid manifest is required.",
      listed: "A current product ID and matching manifest digest in the local review ledger are required.",
      "self-tested": "Self-Tested requires a trusted review of developer functional evidence bound to the product version, manifest and named capability.",
    };
    io.stderr.write(`${errors[badge]}\n`);
    return 1;
  }

  const { product, manifestSha256, catalogScope, evidence } = selection;
  const identifiers = [product.id, product.version, evidence?.capabilityId ?? "", evidence?.evidenceId ?? ""];
  if (identifiers.some((identifier) => credentialPatternIds(identifier).length > 0)) {
    io.stderr.write("A badge identifier matched a known credential pattern. Review the manifest.\n");
    return 1;
  }

  try {
    const design = presentation(badge, selection);
    const files = SafeFiles.createDirectory(target);
    const name = `kosselx-${badge}`;
    files.createText(`${name}.svg`, renderSvg(design));
    files.createText("README.md", `[![KosselX ${design.label}](./${name}.svg)](./${name}.json)\n`);
    files.createJson(`${name}.json`, {
      badge,
      productId: product.id,
      productVersion: product.version,
      protocolVersion: product.protocolVersion,
      manifestSha256,
      ...(catalogScope === undefined ? {} : { catalogScope }),
      ...(evidence === undefined ? {} : {
        capabilityId: evidence.capabilityId,
        evidenceId: evidence.evidenceId,
        catalogArtifact: evidence.artifact,
        artifactSha256: evidence.sha256,
      }),
    });
    io.stdout.write(`Created the KosselX ${design.label} badge and local evidence reference.\n`);
    return 0;
  } catch {
    io.stderr.write("Could not write the badge files. Use a new directory inside a safe existing parent.\n");
    return 1;
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  process.exitCode = runBadgeCli(process.argv.slice(2));
}
