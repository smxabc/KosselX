import type { Product } from '@kosselx/protocol';
import categoryData from '../../../../catalog/categories.json';
import capabilityData from '../../../../catalog/capabilities.json';

export interface TaxonomyEntry {
  id: string;
  name: string;
  description: string;
}

declare const __KOSSELX_CATALOG_MODE__: "demo" | "live";
declare const __KOSSELX_ACTIVE_PRODUCTS__: Product[];

export const isLiveCatalog = __KOSSELX_CATALOG_MODE__ === "live";
export const products = __KOSSELX_ACTIVE_PRODUCTS__.sort((a, b) => a.name.localeCompare(b.name, 'en'));
export const categories: TaxonomyEntry[] = categoryData;
export const capabilities: TaxonomyEntry[] = capabilityData;

export const categoryName = (id: string) => categories.find((entry) => entry.id === id)?.name ?? id;
export const capabilityName = (id: string) => capabilities.find((entry) => entry.id === id)?.name ?? id;
