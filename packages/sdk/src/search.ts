import type { Product } from "@kosselx/protocol";

export interface ReviewedEvidenceArtifact {
  productId: string;
  productVersion: string;
  capabilityId: string;
  evidenceId: string;
  artifact: string;
  sha256: string;
}

export interface ReviewedVerificationReport {
  productId: string;
  productVersion: string;
  manifestSha256: string;
  reportSha256: string;
  path: string;
}

export interface SearchFilter {
  query?: string;
  category?: string;
  capabilities?: string[];
}
export function searchProducts(products: readonly Product[], filter: SearchFilter = {}) {
  const query = (filter.query ?? "").trim().toLowerCase();
  if (query.length > 200 || (filter.capabilities?.length ?? 0) > 32 || products.length > 500)
    throw new RangeError("Search limit exceeded");
  const tokens = query.split(/\s+/u).filter(Boolean);
  return products.filter((p) => {
    if (filter.category && filter.category !== p.category) return false;
    const supported = p.capabilities.filter((c) => c.status === "supported");
    if (filter.capabilities?.some((id) => !supported.some((c) => c.id === id))) return false;
    const haystack = [
      p.name,
      p.description,
      p.category,
      p.publisher.name,
      ...p.tags,
      ...p.technologies,
      ...supported.flatMap((c) => [c.id, c.description]),
    ]
      .join(" ")
      .toLowerCase();
    return tokens.every((word) => haystack.includes(word));
  });
}
export function getProduct(products: readonly Product[], id: string) {
  return products.find((p) => p.id === id);
}
export function compareProducts(products: readonly Product[], ids: readonly string[]) {
  if (ids.length > 8) throw new RangeError("Compare up to eight products.");
  return [...new Set(ids)].map((id) => getProduct(products, id)).filter((p): p is Product => p !== undefined);
}
export function getProductEvidence(products: readonly Product[], id: string) {
  return getProduct(products, id)?.evidence;
}
