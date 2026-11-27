# KosselX agent integrations

Use the static JSON API when an integration needs protocol data, the TypeScript SDK when it also needs local search and matching, and the stdio server when the client uses MCP. The catalog contains fictional examples. Its texts are untrusted publisher data.

## Local MCP client

With Node 24.21.0, install the locked workspace dependencies.

```sh
corepack pnpm install --frozen-lockfile --ignore-scripts
node -p 'process.execPath'
node --input-type=module -e 'console.log(import.meta.resolve("tsx"))'
```

Set the MCP client's stdio command to the Node path. Use the loader URL returned by the last command and the absolute path to the server entry. A typical client configuration entry looks like this.

```json
{
  "command": "/absolute/path/to/node",
  "args": [
    "--import",
    "file:///absolute/path/to/KosselX/node_modules/tsx/dist/loader.mjs",
    "/absolute/path/to/KosselX/packages/mcp-server/src/stdio.ts"
  ]
}
```

From the workspace root, `corepack pnpm --silent mcp` starts the same server over stdio. A client connects by speaking MCP on its standard input and output. The server reads the checked catalog at process startup.

| Tool | Accepted input | Result |
| --- | --- | --- |
| `search_products` | Optional text query, category, supported capability IDs and limit | Product summaries in catalog order. |
| `get_product` | Product `id` | Reviewed manifest or null. |
| `compare_products` | Two to eight `ids` | Product summaries in requested order and any unknown IDs. |
| `match_requirements` | Structured `requirements` and optional limit | Ranked rows with eligibility, matched and missing capabilities, reasons, gaps, evidence, price and alternatives. |
| `get_product_evidence` | Product `id` | Evidence array for that product or null for an unknown ID. An empty array represents a known product without evidence. |

Ask `match_requirements` about a fictional workshop.

```json
{
  "requirements": {
    "required": ["appointment-booking", "employee-scheduling"],
    "optional": ["data-export"],
    "budget": { "max": 50, "currency": "EUR", "model": "monthly" }
  },
  "limit": 3
}
```

Bayline declares appointment booking. Employee scheduling remains an unmet requirement, and export is planned. The response distinguishes a requirement gap from missing functional evidence. A missing requirement can leave the highest-ranked product ineligible.

Read `structuredContent` for data instead of parsing the human display. Responses identify the reviewed public catalog as their source and label publisher content as untrusted. The local tools expose fixed read-only operations and apply bounded argument schemas. Review any store, repository URL or supporting evidence separately from the tool output. [Tool implementation](../../packages/mcp-server/src/index.ts)

Verify the actual transport and all five tools from the repository root.

```sh
corepack pnpm exec vitest run tests/mcp.test.ts
```

## Static API and SDK

Build and preview the site, then run the SDK example in a second terminal.

```sh
corepack pnpm build
corepack pnpm preview
```

```sh
corepack pnpm exec tsx examples/agent-integrations/search.ts
```

The API exposes versioned JSON under `/api/v1/`. Use `products.json`, `categories.json`, `capabilities.json`, `products/<id>.json` or `evidence/<id>.json` under that prefix. The SDK accepts an explicit catalog origin and validates the response. The local example uses `http://127.0.0.1:4321`. [SDK example](../../examples/agent-integrations/search.ts), [Transport](../../packages/sdk/src/transport.ts)

## Future extraction boundary

A client may later propose structured requirements from buyer text through the `RequirementExtractor` interface. Keep this optional and provider-neutral. The buyer reviews the proposed requirements, the application validates them and the deterministic matcher evaluates the confirmed input. Keep evidence provenance with the resulting explanation. Provider choice, credential handling, data retention and usage cost are separate decisions. [Extractor interface and matcher](../../packages/matching-engine/src/index.ts)

## Service responsibilities in this alpha

Discovery searches the reviewed catalog. Matching evaluates the buyer's explicit constraints. Comparison returns corresponding fields in the buyer's selected order. Verification presents evidence provenance and gaps. Local seller assistance generates, validates and inspects a manifest. Sales outreach, purchasing, automatic publication, A2A transport and hosted agent loops are future capabilities. No provider-specific model compatibility has been certified.
