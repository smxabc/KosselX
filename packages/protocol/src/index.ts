import { Ajv, type ErrorObject } from "ajv";
import addFormats from "ajv-formats";
import productSchema from "../schemas/kosselx.schema.json" with { type: "json" };
import reportSchema from "../schemas/kosselx-report.schema.json" with { type: "json" };
import { readCommerceExtension } from "./commerce.ts";
import { isExternalHttpsUrl } from "./external-url.ts";
import type { Evidence, Product, VerificationReport } from "./types.js";

export type { CheckStatus, Evidence, EvidenceKind, LicenseId, Product, VerificationReport } from "./types.js";
export { COMMERCE_EXTENSION, getProductCommerce, rightsStatuses, rightsTypes } from "./commerce.ts";
export type { ProductCommerce, RightsStatus, RightsType } from "./commerce.ts";

export const PROTOCOL_VERSION = "0.1.0";

export type ValidationResult = { ok: boolean; errors: string[] };

const ajv = new Ajv({ allErrors: true, ownProperties: true });
addFormats(ajv);
const productValidator = ajv.compile<Product>(productSchema);
const reportValidator = ajv.compile<VerificationReport>(reportSchema);
const evidenceValidator = ajv.compile<Evidence>({ $ref: `${productSchema.$id}#/definitions/evidence` });

function schemaResult(errors: ErrorObject[] | null | undefined): ValidationResult {
  return {
    ok: false,
    errors: (errors ?? []).map(({ instancePath, message, params }) => {
      const property = params.additionalProperty ?? params.missingProperty;
      const path = property ? `${instancePath}/${property}` : instancePath || "/";
      return `${path} ${message ?? "does not match the schema"}`;
    }),
  };
}

function checkUniqueIds(values: { id: string }[], path: string, errors: string[]): Set<string> {
  const seen = new Set<string>();
  for (const [index, value] of values.entries()) {
    if (seen.has(value.id)) errors.push(`${path}/${index}/id duplicates '${value.id}'`);
    seen.add(value.id);
  }
  return seen;
}

function checkExternalUrl(value: string | undefined, path: string, errors: string[]): void {
  if (value !== undefined && !isExternalHttpsUrl(value))
    errors.push(`${path} must be an HTTPS URL with an external domain and no credentials`);
}

function checkEvidence(value: Evidence, path: string, errors: string[]): void {
  checkExternalUrl(value.url, `${path}/url`, errors);
  if (
    (value.kind === "developer-functional" || value.kind === "independent-functional") &&
    !value.artifact &&
    !value.url
  )
    errors.push(`${path} requires an artifact or URL for functional evidence`);
}

export function validateEvidence(value: unknown): ValidationResult {
  if (!evidenceValidator(value)) return schemaResult(evidenceValidator.errors);
  const errors: string[] = [];
  checkEvidence(value, "/evidence", errors);
  return { ok: errors.length === 0, errors };
}

export function validateProduct(value: unknown): ValidationResult {
  if (!productValidator(value)) return schemaResult(productValidator.errors);

  const errors: string[] = [];
  const evidenceIds = checkUniqueIds(value.evidence, "/evidence", errors);
  checkUniqueIds(value.capabilities, "/capabilities", errors);

  for (const [index, capability] of value.capabilities.entries()) {
    for (const [refIndex, reference] of capability.evidenceRefs.entries()) {
      if (!evidenceIds.has(reference)) {
        errors.push(`/capabilities/${index}/evidenceRefs/${refIndex} references unknown evidence '${reference}'`);
      }
    }
  }
  if (value.pricing.amount !== undefined && ["free", "open-source", "contact"].includes(value.pricing.model)) {
    errors.push(`/pricing/amount is unavailable for model '${value.pricing.model}'`);
  }

  checkExternalUrl(value.demo?.url, "/demo/url", errors);
  checkExternalUrl(value.repository?.url, "/repository/url", errors);
  checkExternalUrl(value.licensing.termsUrl, "/licensing/termsUrl", errors);
  checkExternalUrl(value.links?.website, "/links/website", errors);
  checkExternalUrl(value.links?.documentation, "/links/documentation", errors);
  readCommerceExtension(value, errors);
  for (const [index, screenshot] of value.screenshots.entries()) {
    checkExternalUrl(screenshot.url, `/screenshots/${index}/url`, errors);
  }
  for (const [index, evidence] of value.evidence.entries()) {
    checkEvidence(evidence, `/evidence/${index}`, errors);
  }

  return { ok: errors.length === 0, errors };
}

export function validateReport(value: unknown): ValidationResult {
  if (!reportValidator(value)) return schemaResult(reportValidator.errors);

  const errors: string[] = [];
  checkUniqueIds(value.checks, "/checks", errors);
  return { ok: errors.length === 0, errors };
}

export function starterProduct(): Product {
  return {
    id: "example-product",
    name: "Example Product",
    version: "0.1.0",
    protocolVersion: PROTOCOL_VERSION,
    description: "Replace this text with a description of your product.",
    category: "developer-tools",
    tags: [],
    fictional: true,
    publisher: { id: "example-publisher", name: "Example Publisher" },
    capabilities: [{
      id: "data-export",
      description: "Describe the export format and how to verify it.",
      status: "planned",
      evidenceRefs: [],
    }],
    pricing: { model: "contact" },
    licensing: { id: "LicenseRef-Unspecified" },
    deployment: { modes: [], hosting: [], requirements: [] },
    technologies: [],
    support: { channels: [] },
    evidence: [],
    updatedAt: new Date().toISOString(),
    targetAudience: [],
    installation: { requirements: [] },
    maintenance: { status: "unknown", summary: "Describe maintenance and expected updates." },
    dataProcessing: { personalData: "unknown", requirements: [], summary: "Describe the data the product handles." },
    limitations: ["Replace this entry with a known limitation."],
    repository: null,
    ownership: {
      declaredBy: "Example Publisher",
      statement: "Replace this placeholder with the publisher's ownership or authorization declaration.",
      status: "self-declared",
    },
    extensions: [],
    interfaces: [],
    screenshots: [],
    demo: null,
  };
}
