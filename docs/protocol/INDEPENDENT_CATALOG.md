# Run an independent catalog

A catalog operator can validate the two JSON formats, define its own vocabulary and review policy, and serve the files under its own origin. Import a manifest from the product publisher and keep the product ID, version, license, capability IDs, evidence references and provenance together.

## Validate a portable manifest

From a checkout with the locked workspace dependencies, run the following smoke check against the example. The command reads the JSON locally and prints its commercial disclosures. A catalog can apply the [Draft 7 schema](../../packages/protocol/schemas/kosselx.schema.json), then implement the [reference validator's cross-field rules](../../packages/protocol/src/index.ts) in another language.

```sh
corepack pnpm exec tsx --input-type=module -e '
  import { readFileSync } from "node:fs";
  import { getProductCommerce, validateProduct } from "@kosselx/protocol";
  const manifest = JSON.parse(readFileSync(process.argv[1], "utf8"));
  const result = validateProduct(manifest);
  if (!result.ok) throw new Error(result.errors.join("\n"));
  console.log(JSON.stringify(getProductCommerce(manifest), null, 2));
' docs/protocol/examples/valid-product.json
```

Maintain a publication review record for each accepted manifest. Give users the exact evidence file used for any published evidence digest, with its product version and capability association. Keep price, financial terms and link approval separate from a test result. Attribute publisher claims and review decisions to their respective sources.

The reference catalog tracks accepted file digests in `catalog/reviewed.json` and evidence digests in `catalog/evidence/reviewed.json`. For an authorized real listing, the operator must approve an optional contact link by copying its exact `sellerContactUrl` into the manifest review record. A duplicate product website fails review validation. The operator should use a distinct product URL when the same publisher hosts multiple products.

An independent host can use any URL layout. To support the KosselX SDK, serve the [v1 JSON paths and envelopes](../agents/README.md#static-api-and-sdk) under an HTTPS origin. `loadCatalog` and `loadProduct` take that origin explicitly. Local clients can use loopback HTTP for testing. The independent operator chooses the evidence policy for search and matching.

## Related standards

| Standard | Role alongside KosselX |
| --- | --- |
| [JSON Schema Draft 7](https://json-schema.org/draft-07) | Validates the shape of the product manifest and local verification report. |
| [SPDX License List](https://spdx.org/licenses/) | Supplies identifiers for standard licenses. The manifest records the publisher's stated license ID as a single value. |
| [Schema.org Product](https://schema.org/Product) | Describes products for web discovery. KosselX uses Product microdata on its listing pages and keeps version-scoped claims and evidence in the manifest. |
| [CycloneDX SBOM](https://cyclonedx.org/capabilities/sbom/) | Describes software components and their dependencies. Refer to a reviewed SBOM as a separate artifact when it covers a claim. |
| [OpenAPI](https://spec.openapis.org/oas/v3.2.1.html) | Describes HTTP operations and payloads. A product can declare an API interface and link its documentation. |
| [Model Context Protocol](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) | Lets clients invoke the optional read-only catalog tools. The manifest itself is regular JSON. |
| [Agent2Agent](https://a2a-protocol.org/latest/) | Defines discovery and communication among agent systems. The catalog publishes product disclosures independently of agent-to-agent transport. |
