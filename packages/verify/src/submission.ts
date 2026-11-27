import { createHash } from "node:crypto";
import type { Product, VerificationReport } from "@kosselx/protocol";
import { MANIFEST_VALID_BADGE, renderBadgeSvg } from "./badge.js";
import { credentialPatternIds, DIMENSION_LABELS, MANIFEST_NAME, REPORT_NAME } from "./inspection.js";
import type { SafeFiles } from "./safe-files.js";

export const SUBMISSION_DIRECTORY = "kosselx-submission";
const PREVIEW_NAME = "listing-preview.html";
const BADGE_NAME = "kosselx-manifest-valid";

const REVIEW_README = `# KosselX submission draft

[![KosselX Manifest Valid](./${BADGE_NAME}.svg)](./${BADGE_NAME}.json)

This package is ready for local review. Catalog acceptance requires human review.
The badge records protocol validation. The report records local, unsigned static
checks. Functional testing is outside the scope of this command.

1. Open the [listing preview](./${PREVIEW_NAME}) and check how the declared product details read.
2. Review the [manifest](./${MANIFEST_NAME}) for information you intend to make public. Confirm your authority to share the project details and referenced evidence.
3. Read the [verification report](./${REPORT_NAME}) and address warnings or evidence gaps. Check the SHA-256 values in the [badge evidence](./${BADGE_NAME}.json) against the two JSON files to confirm they belong to this draft.
4. If submissions are open and you decide to request a listing, use the [public KosselX listing template](https://github.com/smxabc/KosselX/issues/new?template=product-listing.yml) to describe the project. Keep this package local until you agree on a review channel. KosselX reviews ownership, licensing and evidence separately.
`;

function sha256(content: string | Uint8Array): string {
  return createHash("sha256").update(content).digest("hex");
}

export function manifestMatchesCredential(text: string): boolean {
  if (credentialPatternIds(text).length > 0) return true;

  // Check every JSON string, including keys and any shadowed by a duplicate key.
  for (const [literal] of text.matchAll(/"(?:[^"\\]|\\.)*"/gu)) {
    const value = JSON.parse(literal) as string;
    const decoded = value.replace(/%([0-9A-Fa-f]{2})/gu, (_, hex: string) =>
      String.fromCharCode(Number.parseInt(hex, 16)),
    );
    if (credentialPatternIds(value).length > 0 ||
        (decoded !== value && credentialPatternIds(decoded).length > 0)) return true;
  }
  return false;
}

function escapeHtml(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

function renderPreview(product: Product, report: VerificationReport): string {
  const description = escapeHtml(product.description);
  const details = [
    ["Version", product.version],
    ["Publisher", product.publisher.name],
    ["Category", product.category],
    ["License", product.licensing.id],
    ["Pricing", [product.pricing.model, product.pricing.amount, product.pricing.currency].join(" ").trim()],
    ["Deployment", product.deployment.modes.join(", ")],
    ["Maintenance", product.maintenance.status],
  ];
  const capabilities = product.capabilities.map(({ id, description: summary, status }) =>
    `<li><strong>${escapeHtml(id)}</strong> (${escapeHtml(status)}) — ${escapeHtml(summary)}</li>`,
  );
  const checks = report.checks.map(({ id, summary, status }) =>
    `<li><strong>${escapeHtml(DIMENSION_LABELS[id as keyof typeof DIMENSION_LABELS] ?? id)}</strong> (${escapeHtml(status)}) — ${escapeHtml(summary)}</li>`,
  );
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
  <title>KosselX listing preview</title>
  <style>
    :root { color-scheme: light dark; }
    body { font: 1rem/1.55 system-ui, sans-serif; margin: 0; }
    main { max-width: 44rem; margin: auto; padding: 2rem 1.25rem; overflow-wrap: anywhere; }
    h1, h2 { line-height: 1.2; }
    dl { display: grid; grid-template-columns: max-content 1fr; gap: .25rem 1rem; }
    dt { font-weight: 650; }
    dd { margin: 0; }
    li { margin-block: .35rem; }
    .description { white-space: pre-wrap; }
  </style>
</head>
<body>
  <main>
    <header>
      <p>Local listing draft · Pending human review${product.fictional ? " · Fictional product" : ""}</p>
      <h1>${escapeHtml(product.name)}</h1>
      <p class="description">${description}</p>
    </header>
    <section>
      <h2>Declared product details</h2>
      <dl>${details.map(([label, value]) => `<dt>${label}</dt><dd>${escapeHtml(value ?? "")}</dd>`).join("")}</dl>
      <h3>Declared capabilities</h3>
      ${capabilities.length > 0 ? `<ul>${capabilities.join("")}</ul>` : "<p>No capabilities were declared.</p>"}
    </section>
    <section>
      <h2>Local static checks</h2>
      <p>Unsigned self-inspection. Functional testing is outside its scope.</p>
      <ul>${checks.join("")}</ul>
    </section>
    <p><a href="./${MANIFEST_NAME}">Manifest</a> · <a href="./${REPORT_NAME}">Verification report</a> · <a href="./README.md">Review instructions</a></p>
  </main>
</body>
</html>
`;
}

export function writeSubmission(
  files: SafeFiles,
  directory: string,
  manifest: Uint8Array,
  product: Product,
  report: VerificationReport,
): void {
  const reportText = `${JSON.stringify(report, null, 2)}\n`;
  const output = files.createChildDirectory(directory);
  output.createFile(MANIFEST_NAME, manifest);
  output.createText(REPORT_NAME, reportText);
  output.createText(PREVIEW_NAME, renderPreview(product, report));
  output.createText(`${BADGE_NAME}.svg`, renderBadgeSvg(MANIFEST_VALID_BADGE));
  output.createJson(`${BADGE_NAME}.json`, {
    badge: "manifest-valid",
    productId: product.id,
    productVersion: product.version,
    protocolVersion: product.protocolVersion,
    manifestSha256: sha256(manifest),
    reportSha256: sha256(reportText),
  });
  // Write the entry point after the files it references.
  output.createText("README.md", REVIEW_README);
}
