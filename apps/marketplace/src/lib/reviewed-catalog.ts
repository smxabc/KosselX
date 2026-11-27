import { readCatalog } from '../../../../scripts/catalog-lib';

declare const __KOSSELX_CHECKOUT_ROOT__: string;
export const marketplaceCheckout = __KOSSELX_CHECKOUT_ROOT__;
export const readMarketplaceCatalog = () => readCatalog(marketplaceCheckout);
