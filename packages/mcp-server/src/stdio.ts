import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createCatalogServer } from "./index.ts";
import { marketplaceCatalogMode, readCatalog, root, selectMarketplaceCatalog } from "../../../scripts/catalog-lib.ts";
import { reviewedReports } from "../../../scripts/public-reports.ts";
const source = readCatalog();
const catalog = selectMarketplaceCatalog(source, marketplaceCatalogMode());
const active = new Set(catalog.products.map(({ id }) => id));
const verificationReports = reviewedReports(root, source)
  .filter(({ receipt }) => active.has(receipt.productId))
  .map(({ receipt, path }) => ({ ...receipt, path }));
await createCatalogServer(catalog.products, { ...catalog, verificationReports }).connect(
  new StdioServerTransport(process.stdin, process.stdout, { maxBufferSize: 64 * 1024 }),
);
