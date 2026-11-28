import { readCatalog, selectMarketplaceCatalog } from '../../../../scripts/catalog-lib';
import { isLiveCatalog } from './catalog';

declare const __KOSSELX_CHECKOUT_ROOT__: string;
export const marketplaceCheckout = __KOSSELX_CHECKOUT_ROOT__;
export const readMarketplaceCatalog = (catalog = readCatalog(marketplaceCheckout)) =>
  selectMarketplaceCatalog(catalog, isLiveCatalog ? 'live' : 'demo');
