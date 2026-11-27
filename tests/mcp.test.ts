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
    const details = await client.callTool({ name: "get_product", arguments: { id: "bayline" } });
    expect(details.structuredContent).toMatchObject({
      product: { id: "bayline" },
      commerce: { pricing: { model: "monthly", amount: 39, currency: "EUR" },
        rights: { type: "subscription", status: "declared" }, sellerContactUrl: null },
    });
    const evidence = await client.callTool({ name: "get_product_evidence", arguments: { id: "ledgerleaf" } });
    expect(evidence.structuredContent).toMatchObject({
      id: "ledgerleaf",
      reviewedArtifacts: [{ evidenceId: "ledgerleaf-csv", capabilityId: "data-export", sha256: expect.stringMatching(/^[a-f0-9]{64}$/u) }],
      reviewedFunctionalArtifacts: [{ evidenceId: "ledgerleaf-csv" }],
    });
    const matches = await client.callTool({ name: "match_requirements", arguments: { requirements: { required: ["data-export"] } } });
    expect(matches.structuredContent).toMatchObject({ matches: expect.arrayContaining([
      expect.objectContaining({ id: "ledgerleaf", evidenceBasis: "reviewed-artifacts" }),
    ]) });
    const unknown = await client.callTool({ name: "get_product_evidence", arguments: { id: "unknown-product" } });
    expect(unknown.structuredContent).toMatchObject({
      evidence: null, reviewedArtifacts: [], reviewedFunctionalArtifacts: [], verificationReports: [],
    });
    const minuteSheet = await client.callTool({ name: "get_product_evidence", arguments: { id: "minutesheet" } });
    expect(minuteSheet.structuredContent).toMatchObject({ verificationReports: [{
      productId: "minutesheet",
      productVersion: "0.1.0",
      path: "reports/minutesheet.json",
      manifestSha256: expect.stringMatching(/^[a-f0-9]{64}$/u),
      reportSha256: expect.stringMatching(/^[a-f0-9]{64}$/u),
    }] });
    for (const args of [{ id: "../other" }, { id: "bayline", url: "https://example.org" }]) {
      const invalid = await client.callTool({ name: "get_product", arguments: args });
      expect(invalid.isError).toBe(true);
    }
  } finally {
    await client.close();
  }
});
