import { expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { fileURLToPath } from "node:url";
it("external stdio client discovers and calls all five read-only tools", async () => {
  const entry = fileURLToPath(new URL("../packages/mcp-server/src/stdio.ts", import.meta.url));
  const client = new Client({ name: "acceptance-client", version: "1.0.0" });
  try {
    await client.connect(
      new StdioClientTransport({
        command: process.execPath,
        args: ["--import", "tsx", entry],
        stderr: "pipe",
      }),
    );
    const { tools } = await client.listTools();
    expect(tools).toHaveLength(5);
    expect(tools.every((t) => t.annotations?.readOnlyHint && !t.annotations?.openWorldHint)).toBe(true);
    const calls: [string, Record<string, unknown>][] = [
      ["search_products", { query: "workshop" }],
      ["get_product", { id: "bayline" }],
      ["compare_products", { ids: ["bayline", "fieldnote"] }],
      ["match_requirements", { requirements: { required: ["appointment-booking"] } }],
      ["get_product_evidence", { id: "bayline" }],
    ];
    for (const [name, args] of calls) {
      const result = await client.callTool({ name, arguments: args });
      expect(result.isError).not.toBe(true);
      expect((result.structuredContent as Record<string, unknown>)?.source).toBe("reviewed-public-catalog");
      expect(JSON.stringify(result)).toContain("bayline");
    }
    for (const args of [{ id: "../other" }, { id: "bayline", url: "https://example.org" }]) {
      const invalid = await client.callTool({ name: "get_product", arguments: args });
      expect(invalid.isError).toBe(true);
    }
  } finally {
    await client.close();
  }
});
