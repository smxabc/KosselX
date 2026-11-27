# KosselX alpha architecture

A maintainer reviews public manifests and evidence in Git. An Astro build produces the same product data for HTML pages, raw downloads and versioned JSON. Browsers run deterministic search and matching locally. The optional MCP process reads the checkout over stdio. No application server or database is required to browse the distribution.

```mermaid
flowchart LR
  Seller[Authorized developer] --> CLI[Local Verify CLI]
  CLI --> Review[Maintainer review]
  Review --> Git[Manifests and review digests]
  Git --> Astro[Static marketplace build]
  Astro --> Buyer[Browser search and compare]
  Astro --> API[JSON and schemas]
  API --> SDK[TypeScript SDK]
  Git --> MCP[Local read-only MCP]
  Buyer --> Match[Deterministic matcher]
  SDK --> Match
  MCP --> Match
```

| Boundary | Implementation and ownership |
|---|---|
| Portable format | `packages/protocol` supplies JSON Schema, TypeScript definitions, field limits, schema/semantic validation, examples and migration rules. It can be used without the catalog. |
| Local evaluation | `packages/verify` bundles an installable workspace executable. It inspects a bounded authorized tree, writes an exclusive report and never runs projects under inspection. |
| Publication | `catalog/products`, vocabulary files, review digests, human provenance review and the build gate control inclusion. The root catalog is limited to 500 products and a bounded public payload. |
| Browser application | Astro static pages, escaped templates and bundled event handlers. Forms create local drafts, search and comparison can be linked by URL, and buyer requirements stay in browser memory. |
| Transport | API v1 envelopes, raw manifests, evidence and schemas share one origin. The SDK fetches only known paths from a caller-selected trusted origin, caps bytes and validates product data. |
| Agents | MCP supplies five bounded read-only tools from reviewed local data. There is no autonomous outgoing communication. |
| Commercial services | Payments, buyer identities, orders and seller analytics would be separate deployments. The public schema and SDK have no dependency on them. |

## Matching rules

A required capability counts only when the manifest declares it supported. Deployment, host, license, technology, support and the budget must also fit. A missing feature, unknown price, different currency or incomparable billing period leaves the requirement open. Monthly and annual subscriptions are compared over twelve months. Upfront cash flow, external hosting, taxes, discounts and currency conversion are outside this calculation. Free software has zero declared license cost. An open-source license alone leaves cost unspecified.

The ordered comparison uses eligibility, required coverage, fewer mandatory failures, optional coverage, independently evidenced relevant capabilities, total functionally evidenced relevant capabilities, latest manifest timestamp, and the canonical product ID. A declaration can meet a constraint while the functional evidence remains missing. The matcher returns both facts. The timestamp orders otherwise similar declarations and says nothing about when the software was last tested. No payment or popularity data enters ranking. [Implementation](packages/matching-engine/src/index.ts) · [Benchmark](docs/benchmark/README.md)

## Public interface

| Path | Response |
|---|---|
| `/api/v1/products.json` | `{apiVersion:"1",products:[...]}` |
| `/api/v1/products/{id}.json` | `{apiVersion:"1",product:{...}}` |
| `/api/v1/evidence/{id}.json` | `{apiVersion:"1",productId,evidence:[...]}` |
| `/api/v1/categories.json`, `/api/v1/capabilities.json` | Versioned arrays of IDs, display names and descriptions |
| `/manifests/{id}/kosselx.json` | Standalone protocol manifest |
| `/schemas/kosselx.schema.json`, `/schemas/kosselx-report.schema.json` | Standalone JSON Schemas |
| `/evidence/ledgerleaf-csv.json` | Reviewed author-run fixture receipt |

Use GET or HEAD. JSON resources use application/json and public read-only CORS on Pages and the local production preview. All routes are built from reviewed inputs. No remote mutation, secrets, telemetry, per-buyer persistence or runtime external dependencies are needed. [Agent guide](docs/agents/README.md)

## Localized marketplace

The Astro build emits English pages and renders static translations from the dictionaries in `apps/marketplace/src/i18n/translations/`. The build translates public text, accessible names and metadata, preserves escaped content and generates alternate language links. Search, comparison and matching reuse the same reviewed catalog identifiers in all five languages. Localized client strings contain explanations and display values. The original protocol data stays available through the shared static API. Run `corepack pnpm exec tsx scripts/localize-inventory.ts --missing=de` after a build to identify translation changes.

## Strategic extension

The commercial vocabulary uses an optional namespaced protocol extension. SDK projections distinguish license type and rights availability from payment cadence. The signed-in seller and payment concepts remain outside the static marketplace. The approved offer index is served at `/api/v1/offers.json`, per-product offers at `/api/v1/offers/{id}.json`, and evidence indexes at `/api/v1/evidence/{id}.json`. Each published artifact or static report is checked against its review digest. Publisher profiles and share cards are derived from the same approved inputs.

The demand workflow keeps briefs in browser memory and permits explicit downloads. The matcher exposes a separate list of mandatory failures and a declared evidence basis. In the official marketplace and MCP server, only eligible version- and capability-bound passing artifact receipts contribute evidence weight. The separate evaluation package describes and bounds assessment-provider output. [Demonstration](docs/demo/README.md) · [Independent catalogs](docs/protocol/INDEPENDENT_CATALOG.md) · [Evaluation interface](docs/evaluation/README.md)
