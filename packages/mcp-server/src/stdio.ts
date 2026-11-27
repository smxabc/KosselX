import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createCatalogServer } from "./index.ts";
import { readCatalog, root } from "../../../scripts/catalog-lib.ts";
import { reviewedReports } from "../../../scripts/public-reports.ts";
const catalog = readCatalog();
const verificationReports = reviewedReports(root, catalog).map(({ receipt, path }) => ({ ...receipt, path }));
await createCatalogServer(catalog.products, { ...catalog, verificationReports }).connect(
  new StdioServerTransport(process.stdin, process.stdout, { maxBufferSize: 64 * 1024 }),
);
