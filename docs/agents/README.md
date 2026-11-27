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
| `search_products` | Optional text query, category, supported capability IDs and limit | Product summaries with a `commerce` object in catalog order. |
| `get_product` | Product `id` | Reviewed manifest and `commerce` object. Both are null for an unknown ID. |
| `compare_products` | Two to eight `ids` | Product summaries with a `commerce` object in requested order and any unknown IDs. |
| `match_requirements` | Structured `requirements` and optional limit | Ranked rows with eligibility, capabilities, reasons, gaps, evidence basis, price, commercial terms and alternatives. |
| `get_product_evidence` | Product `id` | Publisher evidence records, artifact receipts and `verificationReports`. `evidence` is null for an unknown ID and an empty array for a known product without evidence. |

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

Read `structuredContent` for machine data. Responses identify the reviewed public catalog as their source and label publisher content as untrusted. The local tools expose fixed read-only operations and apply bounded argument schemas. Review any store, repository URL or supporting evidence separately from the tool output. [Tool implementation](../../packages/mcp-server/src/index.ts)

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

The API exposes versioned JSON under `/api/v1/`. All envelopes include `apiVersion: "1"`. The SDK accepts an explicit catalog origin and validates the response shape. The local example uses `http://127.0.0.1:4321`. [SDK example](../../examples/agent-integrations/search.ts), [Transport](../../packages/sdk/src/transport.ts)

| Resource | Data |
| --- | --- |
| `products.json` or `products/<id>.json` | `products` array or one `product` manifest. |
| `categories.json` or `capabilities.json` | `categories` or `capabilities` taxonomy array. |
| `offers.json` or `offers/<id>.json` | `offers` array or one `offer` with `productId`, `productVersion`, `pricing`, `rights` and `sellerContactUrl`. |
| `evidence/<id>.json` | `productId`, version-scoped publisher `evidence`, `reviewedArtifacts`, `reviewedFunctionalArtifacts` and available `verificationReports`. |

Read the billing model from `pricing.model` and the proposed arrangement from `rights.type`. `rights.status` distinguishes declared, negotiable and unknown terms. A `null` contact URL indicates that the catalog provides no seller contact for the listing. The fictional examples omit seller contact links. For an authorized listing, follow the seller's published terms and agree deliverables, rights and any transfer with the seller. [Commerce fields](../protocol/README.md#pricing-and-licensing)

Each receipt binds a product version, evidence ID and capability to the SHA-256 of the artifact at the stated catalog-relative path. The reviewed functional subset contains associated passing artifacts. If the manifest declares a repository commit, the artifact's `sourceCommit` must match that commit for the run to qualify. An author-run receipt applies to the specified test scope. A client that downloads an artifact can compare its bytes to `sha256`. Public evidence and receipt claims fetched from another catalog have that catalog's provenance.

Use `getProductCommerce(await loadProduct(origin, id))` to interpret a raw manifest. `loadProductEvidence(origin, id)` returns the publisher evidence, both artifact receipt arrays and `verificationReports`. Omitting a receipt array in an earlier v1 response yields an empty array for that field. To match with reviewed evidence, pass `reviewedFunctionalArtifacts` as the third argument to `matchRequirements`. Gather receipts for each product in the comparison. With no third argument, the matcher reports publisher-declared evidence as its basis.

A verification receipt records the product ID and version, `manifestSha256`, `reportSha256` and the catalog-relative `reports/<id>.json` path. Pass a receipt to `loadVerificationReport(origin, receipt)` to read the report and its manifest from the same origin. The SDK checks both exact byte digests and validates the product version and report scope. The report describes local static and metadata checks. Functional evidence has its own scope and receipt.

## Future extraction boundary

A client may later propose structured requirements from buyer text through the `RequirementExtractor` interface. Keep this optional and provider-neutral. The buyer reviews the proposed requirements, the application validates them and the deterministic matcher evaluates the confirmed input. Keep evidence provenance with the resulting explanation. Provider choice, credential handling, data retention and usage cost are separate decisions. [Extractor interface and matcher](../../packages/matching-engine/src/index.ts)

## Service responsibilities in this alpha

Discovery searches the reviewed catalog. Matching evaluates the buyer's explicit constraints. Comparison returns corresponding fields in the buyer's selected order. Verification presents evidence provenance and gaps. Local seller assistance generates, validates and inspects a manifest. Sales outreach, purchasing, automatic publication, A2A transport and hosted agent loops are future capabilities. No provider-specific model compatibility has been certified.
