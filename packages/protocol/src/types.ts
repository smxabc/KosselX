export type EvidenceKind =
  | "metadata"
  | "static"
  | "developer-functional"
  | "independent-functional";

export interface Evidence {
  id: string;
  kind: EvidenceKind;
  summary: string;
  artifact?: string;
  url?: string;
}

export type LicenseId =
  | "MIT"
  | "Apache-2.0"
  | "BSD-2-Clause"
  | "BSD-3-Clause"
  | "ISC"
  | "MPL-2.0"
  | "GPL-2.0-only"
  | "GPL-2.0-or-later"
  | "GPL-3.0-only"
  | "GPL-3.0-or-later"
  | "AGPL-3.0-only"
  | "AGPL-3.0-or-later"
  | "LGPL-3.0-only"
  | "LGPL-3.0-or-later"
  | "Unlicense"
  | "LicenseRef-Proprietary"
  | "LicenseRef-Commercial"
  | "LicenseRef-Source-Acquisition"
  | "LicenseRef-Unspecified";

type VendorScalar = string | number | boolean | null;

export interface Product {
  id: string;
  name: string;
  version: string;
  protocolVersion: "0.1.0";
  description: string;
  category: string;
  tags: string[];
  fictional: boolean;
  publisher: { id: string; name: string };
  capabilities: {
    id: string;
    description: string;
    status: "supported" | "planned" | "unsupported";
    evidenceRefs: string[];
  }[];
  pricing: {
    model: "free" | "open-source" | "one-time" | "monthly" | "annual" | "source-acquisition" | "contact";
    amount?: number;
    currency?: string;
  };
  licensing: { id: LicenseId; termsUrl?: string };
  deployment: { modes: string[]; hosting: string[]; requirements: string[] };
  technologies: string[];
  support: { channels: string[] };
  evidence: Evidence[];
  updatedAt: string;
  targetAudience: string[];
  installation: { requirements: string[] };
  maintenance: {
    status: "active" | "maintenance-only" | "archived" | "prototype" | "unknown";
    summary: string;
  };
  dataProcessing: {
    personalData: "none" | "may-process" | "processes" | "unknown";
    requirements: string[];
    summary: string;
  };
  limitations: string[];
  repository: { url: string; commit: string } | null;
  ownership: { declaredBy: string; statement: string; status: "self-declared" };
  extensions: {
    mechanism: "plugin" | "configuration" | "source" | "api" | "webhook" | "other";
    description: string;
  }[];
  interfaces: {
    kind: "web" | "api" | "cli" | "desktop" | "mobile" | "webhook" | "file" | "other";
    description: string;
  }[];
  screenshots: { url: string; alt: string }[];
  demo: { url: string; authorized: true } | null;
  links?: { website?: string; documentation?: string };
  vendorExtensions?: Record<string, Record<string, VendorScalar | VendorScalar[]>>;
}

export type CheckStatus = "PASS" | "FAIL" | "WARN" | "NOT_TESTED" | "NOT_APPLICABLE";

export interface VerificationReport {
  protocolVersion: "0.1.0";
  toolVersion: string;
  productId: string;
  productVersion: string;
  commit: string | null;
  timestamp: string;
  environment: { platform: string; node: string };
  origin: "local-self-inspection";
  checks: {
    id: string;
    status: CheckStatus;
    summary: string;
    evidenceRefs: string[];
    kind: EvidenceKind;
  }[];
  limitations: string[];
}
