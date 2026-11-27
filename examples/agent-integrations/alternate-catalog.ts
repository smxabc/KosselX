import { realpathSync } from "node:fs";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { readCatalog } from "../../scripts/catalog-lib.ts";
import { createCatalogServer } from "../../packages/mcp-server/src/index.ts";

// The operator selects one catalog directory at startup. Tool inputs have no path option.
if (process.argv.length !== 3) throw new Error("Supply the root of the locally reviewed catalog.");
const catalog = readCatalog(realpathSync(process.argv[2]));
await createCatalogServer(catalog.products, catalog).connect(
  new StdioServerTransport(process.stdin, process.stdout, { maxBufferSize: 64 * 1024 }),
);
