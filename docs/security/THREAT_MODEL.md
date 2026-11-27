# KosselX alpha threat model

## Scope and authority

The alpha prepares a static marketplace and JSON catalog from repository data.
Buyers browse, compare and match reviewed declarations. Sellers and reviewers
generate local draft JSON. The Verify CLI reads a selected checkout and can
create a manifest or a report. A developer can start a read-only MCP server
over stdio or point the SDK at a catalog origin. The preview server binds to
loopback. [Build and API](../../scripts/static-api.ts) · [Preview](../../scripts/serve.ts) · [MCP](../../packages/mcp-server/src/stdio.ts)

The reviewed checkout and its operator are trusted to define fixture catalog
content, dependencies and release artifacts. Seller input, public responses,
buyer parameters, external URLs and files inside a scanned checkout are
untrusted. The alpha fixtures and local outputs do not grant authority to
approve a real listing, choose a provider, contact a third party, or publish.
[Project instructions](../../AGENTS.md)

The assets are the user's checkout and files, unpublished drafts and
credentials, catalog and release integrity, evidence provenance, browser and
agent authority, and availability of bounded parsing and inspection.

## Boundaries

| Flow | Control and expected result | Source |
| --- | --- | --- |
| Publisher file to catalog build | A tracked review entry binds the product ID, fictional scope and SHA-256 of the approved bytes. The loader checks path, file size, digest, schema, identity and taxonomy. Generated routes consume those reviewed records. | [Catalog loader](../../scripts/catalog-lib.ts) · [Review ledger](../../catalog/reviewed.json) |
| Catalog and browser input to rendered pages | Product data goes through Astro interpolation and client-side text nodes. The built header policy limits script and network origins, frames and sensitive browser features. Draft exports use browser-created downloads. Host enforcement is a deployment property. | [Product page](../../apps/marketplace/src/pages/products/%5Bid%5D.astro) · [Browser matching](../../apps/marketplace/src/scripts/match.ts) · [Headers](../../apps/marketplace/public/_headers) · [Draft forms](../../apps/marketplace/src/scripts/export-form.ts) |
| Project directory to Verify | The CLI validates bounded JSON and reads recognized files with type, link, path and size checks. Inspection uses file presence and text patterns. Output is stdout or an exclusively created file. Human report formatting allows fixed summary text and evidence types. | [CLI](../../packages/verify/src/cli.ts) · [File operations](../../packages/verify/src/safe-files.ts) · [Inspection](../../packages/verify/src/inspection.ts) |
| Validated data to a local badge | Manifest Valid requires schema validation. Listed requires a current reviewed catalog entry and digest. Self-Tested adds a passing developer result whose identity and artifact digest match the reviewed manifest and named capability. The evidence reference records the verified digests. The SVG uses fixed markup and a validated capability ID. | [Badge generator](../../scripts/badges.ts) · [Badge tests](../../tests/badges.test.ts) |
| Origin to SDK and agent | The SDK accepts a caller-selected HTTPS origin or loopback and fetches fixed catalog paths without cookies or redirects. It checks version, size, shape and identity. MCP tools read reviewed catalog data with bounded arguments and label seller content untrusted. The consuming agent controls any capability granted by its host. | [SDK transport](../../packages/sdk/src/transport.ts) · [MCP tools](../../packages/mcp-server/src/index.ts) |
| Local reviewer to release | The checked-in lockfile and workspace configuration define the reviewed toolchain. The catalog workflow can generate deployable output. The operator controls the target, permissions, workflow credentials and approval of the exact revision. | [Workspace scripts](../../package.json) · [Install build allowlist](../../pnpm-workspace.yaml) · [Catalog review workflow](TRUST.md) |

## Scenarios to keep under test

| Scenario | Impact and controls | Check or action |
| --- | --- | --- |
| A checkout author supplies a symlink, hard link, special file, oversized input or conflicting output path. | The CLI could read outside the intended scope, block, leak a value, or overwrite a file. Bounded reads, link checks, redaction and exclusive creation protect the common local case. The scanner shares filesystem privileges with its operator. | Exercise link, traversal, size, redaction and collision cases. Inspect a stable copy of an untrusted checkout. [Verify tests](../../tests/verify.test.ts) |
| A seller submits arbitrary text, unsafe URLs, an inflated evidence level or a forged report. | Content could mislead buyers or feed an instruction to an agent. The schema bounds data and validates URL syntax and references. Text rendering, read-only tools, and manual provenance review add separate protections. A schema-valid URL gives no assurance about its destination. | Test escaping and agent read-only scope. Review the source, version and reviewer behind any functional claim before promotion. [Protocol](../../packages/protocol/src/index.ts) · [Evidence policy](../../catalog/evidence/README.md) |
| A draft form submits natively when JavaScript is absent or fails to load. | Sensitive draft values could appear in navigation, logs or browser history. | Confirm each form stays inert until its download handler is ready. Test with JavaScript disabled before release. [Draft form](../../apps/marketplace/src/components/JsonForm.astro) |
| A catalog edit or release is made without approval. | Listings or evidence could appear in browser pages, APIs, downloads and agent results. The digest gate binds reviewed bytes. An actor who can edit the review ledger and release configuration can change both. | Test mismatched reviews. Require human approval of manifest digests and release revision, isolate publish credentials from untrusted changes, and inspect all public outputs. [Catalog loader](../../scripts/catalog-lib.ts) · [Static API](../../scripts/static-api.ts) |
| An untrusted response or request consumes excessive resources. | Large catalogs, manifests, trees and tool calls can exhaust CPU or memory. Transport size, JSON schema, tool argument, and filesystem budgets limit alpha workloads. | Retain oversized and malformed input tests, monitor resource use on fixture workloads, and check host request limits during deployment review. [SDK transport](../../packages/sdk/src/transport.ts) · [Inspection limits](../../docs/verify/README.md) |
| A private log or credential is copied into public evidence. | Public HTML or JSON can be cached, mirrored and copied into agent context. | Review the actual files and API payload before publishing. Quarantine exposed artifacts and coordinate rotation or remediation when applicable. [Evidence policy](../../catalog/evidence/README.md) · [Takedown process](TRUST.md) |

Concurrent changes by another process running under the same user can affect
the consistency of an inspection. A Git HEAD in a report identifies the
observed repository metadata and does not freeze working-tree contents.
Verification is static, scoped and unsigned. The checked-in digest is an
integrity record for the review workflow. It carries no cryptographic
signature of publisher identity.

## Publication review

Verify the selected host applies the intended headers and MIME types to every
route. Confirm draft forms are inert without their handler, third-party URLs
and HTML are never auto-loaded from seller data, and the catalog build refuses
unreviewed changes. Review cache invalidation, rollback and incident access
before serving live content. Deployment configuration, live domains, provider
policy, reporting contacts, and retention periods require operator decisions.
