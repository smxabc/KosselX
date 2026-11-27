import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { z } from "zod";
import type { Requirements } from "@kosselx/matching-engine";

const item = z.object({ id: z.string() });
const match = item.extend({
  eligible: z.boolean(),
  reasons: z.array(z.string()),
  gaps: z.array(z.string()),
  mandatoryGaps: z.array(z.string()),
});
const comparable = item.extend({
  commerce: z.object({ rights: z.object({ type: z.string() }), sellerContactUrl: z.string().nullable() }),
  capabilities: z.array(z.object({ id: z.string(), status: z.string() })),
});

export async function runBuyerAgent(catalogRoot: string, request: Requirements) {
  const client = new Client({ name: "minutesheet-demo-buyer", version: "1.0.0" });
  const server = fileURLToPath(new URL("./alternate-catalog.ts", import.meta.url));
  async function call<T>(name: string, args: Record<string, unknown>, schema: z.ZodType<T>) {
    const answer = await client.callTool({ name, arguments: args });
    assert.ok(!answer.isError, name + " failed");
    return schema.parse(answer.structuredContent);
  }
  try {
    await client.connect(
      new StdioClientTransport({
        command: process.execPath,
        args: ["--import", "tsx", server, catalogRoot],
        stderr: "pipe",
      }),
    );
    const { tools } = await client.listTools();
    assert.ok(
      tools.every((tool) => tool.annotations?.readOnlyHint && tool.annotations.openWorldHint === false),
    );
    const discovery = await call(
      "search_products",
      { capabilities: request.required },
      z.object({ products: z.array(item) }),
    );
    const ranked = await call(
      "match_requirements",
      { requirements: request, limit: 6 },
      z.object({ matches: z.array(match) }),
    );
    const top = ranked.matches[0];
    assert.ok(top?.eligible && discovery.products.some((p) => p.id === top.id));
    const details = await call(
      "get_product",
      { id: top.id },
      z.object({ product: item.extend({ version: z.string() }) }),
    );
    const evidence = await call(
      "get_product_evidence",
      { id: top.id },
      z.object({
        reviewedFunctionalArtifacts: z.array(
          z.object({ sha256: z.string(), productVersion: z.string(), capabilityId: z.string() }),
        ),
      }),
    );
    const compared = await call(
      "compare_products",
      { ids: [top.id, "fieldnote"] },
      z.object({ products: z.array(comparable) }),
    );
    const noFit = await call(
      "match_requirements",
      {
        requirements: { ...request, required: [...(request.required ?? []), "invoice-generation"] },
        limit: 6,
      },
      z.object({ matches: z.array(match) }),
    );
    assert.ok(noFit.matches.every((row) => !row.eligible));
    return {
      product: details.product,
      evidence: evidence.reviewedFunctionalArtifacts,
      comparison: compared.products,
      reasons: top.reasons,
      gaps: top.gaps,
      unmet: noFit.matches.find((row) => row.id === top.id)?.mandatoryGaps ?? [],
    };
  } finally {
    await client.close();
  }
}
