import type { Product } from '@kosselx/protocol';
import categoryData from '../../../../catalog/categories.json';
import capabilityData from '../../../../catalog/capabilities.json';

export interface TaxonomyEntry {
  id: string;
  name: string;
  description: string;
}

const manifests = import.meta.glob<Product>('../../../../catalog/products/*.json', {
  eager: true,
  import: 'default',
});

export const products = Object.values(manifests).sort((a, b) => a.name.localeCompare(b.name, 'en'));
export const categories: TaxonomyEntry[] = categoryData;
export const capabilities: TaxonomyEntry[] = capabilityData;

export const categoryName = (id: string) => categories.find((entry) => entry.id === id)?.name ?? id;
export const capabilityName = (id: string) => capabilities.find((entry) => entry.id === id)?.name ?? id;
