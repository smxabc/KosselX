import { isExternalHttpsUrl } from "./external-url.ts";
import type { LicenseId, Product } from "./types.ts";

export const COMMERCE_EXTENSION = "org.kosselx.commerce";
export const rightsTypes = ["software-license", "subscription", "project-acquisition", "unknown"] as const;
export const rightsStatuses = ["declared", "negotiable", "unknown"] as const;
export type RightsType = (typeof rightsTypes)[number];
export type RightsStatus = (typeof rightsStatuses)[number];

interface CommerceExtension {
  version: 1;
  rightsType: RightsType;
  rightsStatus: RightsStatus;
  sellerContactUrl?: string;
}

export interface ProductCommerce {
  pricing: Product["pricing"];
  rights: { type: RightsType; status: RightsStatus; licenseId: LicenseId; termsUrl: string | null };
  sellerContactUrl: string | null;
}

export function readCommerceExtension(product: Product, errors?: string[]): CommerceExtension | undefined {
  const entry = product.vendorExtensions?.[COMMERCE_EXTENSION];
  if (!entry) return undefined;
  const path = `/vendorExtensions/${COMMERCE_EXTENSION}`;
  const extra = Object.keys(entry).filter(
    (key) => !["version", "rightsType", "rightsStatus", "sellerContactUrl"].includes(key),
  );
  for (const key of extra) errors?.push(`${path}/${key} is not a commerce extension field`);
  const rightsType = rightsTypes.find((type) => type === entry.rightsType);
  const rightsStatus = rightsStatuses.find((status) => status === entry.rightsStatus);
  if (entry.version !== 1) errors?.push(`${path}/version must be 1`);
  if (!rightsType) errors?.push(`${path}/rightsType must be a supported rights type`);
  if (!rightsStatus) errors?.push(`${path}/rightsStatus must be a supported rights status`);
  const contact = entry.sellerContactUrl;
  const validContact = typeof contact === "string" && contact.length <= 500 && isExternalHttpsUrl(contact);
  if (contact !== undefined && !validContact)
    errors?.push(`${path}/sellerContactUrl must be an HTTPS URL with an external domain and no credentials`);
  if (contact !== undefined && product.fictional)
    errors?.push(`${path}/sellerContactUrl requires a non-fictional product`);
  if (extra.length || entry.version !== 1 || !rightsType || !rightsStatus) return undefined;

  return {
    version: 1,
    rightsType,
    rightsStatus,
    sellerContactUrl: validContact && !product.fictional ? contact : undefined,
  };
}

/** Maps publisher disclosures, without assigning catalog approval or legal effect. */
export function getProductCommerce(product: Product): ProductCommerce {
  const entry = readCommerceExtension(product);
  const acquisition = product.pricing.model === "source-acquisition" ||
    product.licensing.id === "LicenseRef-Source-Acquisition";
  const openSourceLicense = product.pricing.model === "open-source" && !product.licensing.id.startsWith("LicenseRef-");
  const type = acquisition ? "project-acquisition" : openSourceLicense ? "software-license" : "unknown";
  const status = acquisition ? "negotiable" : openSourceLicense ? "declared" : "unknown";
  return {
    pricing: { ...product.pricing },
    rights: {
      type: entry?.rightsType ?? type,
      status: entry?.rightsStatus ?? status,
      licenseId: product.licensing.id,
      termsUrl: product.licensing.termsUrl ?? null,
    },
    sellerContactUrl: entry?.sellerContactUrl ?? null,
  };
}
