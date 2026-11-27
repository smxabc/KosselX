export * from "./search.ts";
export { matchRequirements } from "@kosselx/matching-engine";
export type { Requirements } from "@kosselx/matching-engine";
export type { Product, Evidence } from "@kosselx/protocol";
export { getProductCommerce } from "@kosselx/protocol/commerce";
export type { ProductCommerce, RightsStatus, RightsType } from "@kosselx/protocol/commerce";
export { loadCatalog, loadProduct, loadProductEvidence, loadVerificationReport } from "./transport.ts";
