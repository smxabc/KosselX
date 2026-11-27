import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createCatalogServer } from "./index.ts";
import { readCatalog } from "../../../scripts/catalog-lib.ts";
await createCatalogServer(readCatalog().products).connect(
  new StdioServerTransport(process.stdin, process.stdout, { maxBufferSize: 64 * 1024 }),
);
