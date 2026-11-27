# KosselX

Build. List. Sell.

The open software exchange for the AI-powered development economy.

**Public release v0.1.0-alpha.1.** Explore five fictional software products, compare their declared capabilities, inspect evidence, and export a buyer brief. The alpha runs locally with no accounts, payments, remote agents or model keys.

[Open the marketplace](https://kosselx.pages.dev/) · [Download the marketplace and verification CLI](https://github.com/smxabc/KosselX/releases) · [Browse platform screenshots](docs/screenshots)

![German marketplace homepage in light mode](docs/screenshots/de-hell.png)

Browse in [English](https://kosselx.pages.dev/), [Deutsch](https://kosselx.pages.dev/de/), [Español](https://kosselx.pages.dev/es/), [Français](https://kosselx.pages.dev/fr/) or [简体中文](https://kosselx.pages.dev/zh/). Switch between light, dark and system appearance from any page.

## Run the developer-to-buyer demonstration

**Local release candidate v0.1.0-alpha.2** adds MinuteSheet, a working local time-log converter with a fictional listing. From an installed checkout, run:

```sh
corepack pnpm demo
```

The demo executes three first-party tests, prepares a review package, admits its approved bytes to an isolated six-product catalog and calls a separate read-only MCP server. Compare a qualifying product with a near match and see which evidence is missing. To keep the private files for inspection, use `corepack pnpm demo --keep`. [Walkthrough and screenshots](docs/demo/README.md) · [Private pilot evidence](docs/strategy/pilot-validation.md) · [Founding strategy extension](docs/strategy/founding-extension.md) · [Evaluation interface](docs/evaluation/README.md)

## The problem and our mission

Independent software is easier to build than it is to discover and evaluate. A workshop comparing booking tools needs to know whether a product can schedule employees, operate in its environment and justify its claims. KosselX gives builders a free, portable listing format and gives buyers explicit answers and gaps. Projects built using traditional tools and AI-assisted workflows are equally welcome.

## What KosselX does

- **Marketplace** — search by keyword, capability or category. Read product details, compare products, build a requirements brief and see why candidates do or do not fit.
- **Protocol 0.1.0** — describe capabilities, scope, software licenses, pricing, environment, ownership declarations and evidence in versioned JSON.
- **Verify** — inspect your authorized local checkout and generate a redacted static report. Missing functional tests stay visible.
- **SDK and agents** — consume the read-only API over HTTP or interact through a local MCP server. All ranking is deterministic.

## Quickstart

Use Node **24.21.0** with Corepack in the repository root.

```sh
corepack pnpm install --frozen-lockfile --ignore-scripts
corepack pnpm build
corepack pnpm preview
```

Open **http://127.0.0.1:4321/**. For development run `corepack pnpm dev`. After the initial dependency installation the application and tools run offline. Browser testing also needs the pinned Playwright browser.

```sh
PLAYWRIGHT_SKIP_BROWSER_GC=1 corepack pnpm exec playwright install chromium
corepack pnpm check
corepack pnpm benchmark
```

## A developer-to-buyer walkthrough

1. Run the authored [Ledgerleaf CSV fixture](examples/demo-products/ledgerleaf/README.md). Two assertions exercise a quoted invoice number and an empty table. Compare the recorded source hashes with your checkout.
2. Inspect the fictional [Ledgerleaf manifest](catalog/products/ledgerleaf.json). Only its CSV capability references the author-run result.
3. Open **Find a match**, require **Data export** and **Invoice generation** and select **MIT**. Ledgerleaf declares both capabilities. The CSV evidence is shown alongside the missing invoice-generation evidence. Download the result. A buyer can also export a reusable brief from **Buyer requests**.
4. Open **List your product** to prepare a manifest for software you control. The review flow covers authorization, evidence and publication scope. [Contributing](CONTRIBUTING.md)

## Protocol example

One capability from a product manifest is shown below. The complete JSON includes publisher, pricing, licensing, deployment and evidence records.

```json
{"id":"data-export","description":"Export invoice numbers, dates, totals and currencies as CSV.","status":"supported","evidenceRefs":["ledgerleaf-csv"]}
```

Use the [formal specification](docs/protocol/README.md), [manifest schema](packages/protocol/schemas/kosselx.schema.json), [report schema](packages/protocol/schemas/kosselx-report.schema.json) and [valid and invalid examples](docs/protocol/examples).

## Verification example

```sh
mkdir my-demo
corepack pnpm exec kosselx init ./my-demo
corepack pnpm exec kosselx validate ./my-demo
corepack pnpm exec kosselx verify ./my-demo
corepack pnpm exec kosselx report ./my-demo
```

Inspect `my-demo/kosselx-report.json`. Checks record PASS, WARN, FAIL, NOT_TESTED or NOT_APPLICABLE. The scanner never installs or runs the inspected software. [Verifier and limits](docs/verify/README.md) · [Reproducible report](examples/verification/README.md)

## Marketplace screenshots

Local alpha.2 redesign, captured from the working static build: [Light](docs/demo/screenshots/exchange-light.png) · [Dark](docs/demo/screenshots/exchange-dark.png) · [Mobile](docs/demo/screenshots/exchange-mobile.png) · [Browse products](docs/demo/screenshots/exchange-catalog.png)

Public alpha.1 captures follow.

[Light](docs/screenshots/de-hell.png) · [Dark](docs/screenshots/de-dunkel.png) · [Mobile](docs/screenshots/de-mobil.png) · [Matching](docs/screenshots/de-bedarf.png) · [Comparison](docs/screenshots/de-vergleich.png) · [Français](docs/screenshots/fr-clair.png) · [简体中文](docs/screenshots/zh-mobile.png)

## SDK usage

```ts
import {loadCatalog, searchProducts, compareProducts, matchRequirements} from '@kosselx/sdk';

const catalog = await loadCatalog('http://127.0.0.1:4321');
const workshopSoftware = searchProducts(catalog, {query: 'workshop'});
const comparison = compareProducts(catalog, ['bayline', 'ledgerleaf']);
const matches = matchRequirements(catalog, {required: ['appointment-booking', 'employee-scheduling']});
console.log(workshopSoftware.length, comparison.length, matches[0].missing);
```

Run `corepack pnpm exec tsx examples/agent-integrations/search.ts` against the local preview. Public endpoints, response shapes and scope are listed in [Architecture](ARCHITECTURE.md).

## MCP integration

Use `corepack pnpm --silent mcp` from this checkout, or configure your client with absolute paths as shown in the [stdio setup](docs/agents/README.md). Five tools search products, get details, compare products, match requirements and retrieve evidence. The test suite uses an actual external stdio client. Provider-specific compatibility and remote hosting are future work.

## Benchmark results

On eleven labeled **synthetic** requests, keyword search selected the expected top product or abstention in **4/11** cases, structured matching in **9/11**, and evidence-aware matching in **11/11**. Two deliberately constructed evidence ties distinguish the last two approaches. These results describe this fixture set. [Dataset, methodology and measured timings](docs/benchmark/results.md)

## Architecture and security model

The TypeScript workspaces are `apps/marketplace` and `packages/{protocol,verify,sdk,matching-engine,mcp-server}`. Git stores catalog entries, reviewed digests and public evidence. Static HTTP responses share a single origin. The SDK and CLI work independently of a commercial backend. [Architecture](ARCHITECTURE.md) · [Decisions](DECISIONS.md)

Listing text is untrusted. Verification stays local and bounded. Public pull requests run on standard hosted runners with read-only checkout permissions and deploy no software. A declaration or self-inspection cannot establish ownership, security or independent reproduction. [Threat model](docs/security/THREAT_MODEL.md) · [Trust and removal](docs/security/TRUST.md) · [Security policy](SECURITY.md)

## Project status, roadmap and contributing

The alpha source is public on GitHub. The five demo products are fictional. Real product submissions require moderation and authorization. Private accounts, transactions and independent execution infrastructure are future work. [Progress](PROGRESS.md) · [Roadmap](ROADMAP.md) · [Release checklist](RELEASE_CHECKLIST.md) · [Handover](HANDOVER.md) · [Contributing](CONTRIBUTING.md)

## License

Original KosselX code is licensed under [Apache-2.0](LICENSE). The license includes copyright and patent terms and requires preservation of applicable notices when redistributing. The name and marks are separate. Listed products and third-party dependencies retain their respective licenses. A public listing grants no right to resell or redistribute a seller's software. [Dependency notices](docs/licenses.md)
