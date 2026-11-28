# KosselX

Build. List. Sell.

The open software exchange for the AI-powered development economy.

**Release series.** This checkout contains v0.1.0-alpha.3. See [GitHub releases](https://github.com/smxabc/KosselX/releases) for published revisions and downloads.

KosselX is a free alpha for discovering and comparing independent software. The public marketplace is open for free listing review and displays entries after maintainers approve the publisher’s authority, information and links. Purchases and payments are handled by sellers. The repository includes fictional test fixtures for reproducing the matching and evidence workflows.

[Browse software](https://kosselx.pages.dev/explore/) · [Propose a software listing](https://github.com/smxabc/KosselX/issues/new?template=product-listing.yml) · [Releases and downloads](https://github.com/smxabc/KosselX/releases)

![KosselX optical launch artwork](apps/marketplace/public/plates/bayline-optic.webp)

Browse in [English](https://kosselx.pages.dev/), [Deutsch](https://kosselx.pages.dev/de/), [Español](https://kosselx.pages.dev/es/), [Français](https://kosselx.pages.dev/fr/) or [简体中文](https://kosselx.pages.dev/zh/). Switch between light, dark and system appearance from any page.

## Reproduce the developer-to-buyer workflow locally

Follow a small local project from its first CSV export to a buyer decision. MinuteSheet's listing is fictional. The converter, three first-party functional tests, verification report and local MCP calls are reproducible.

1. Start the local preview and open the buyer workspace at `/requests/`. Require **Data export** and **Offline work**. Set deployment to **Local CLI**, rights to **Software license**, required technology to **Node.js** and maximum budget to **0 EUR** with **One-time** billing to reproduce the exact fixture.
2. Inspect MinuteSheet and compare it with Fieldnote. The reviewed author-run evidence covers CSV export. Separate evidence for offline use is missing. Require invoice generation as well to see an unmet mandatory requirement.
3. To reproduce the seller side, run the command below from an installed checkout. It creates a review package, adds its reviewed bytes to an isolated six-product catalog, then asks a separate local MCP server to find the match.

```sh
corepack pnpm demo
```

Add `--keep` to review the generated manifest, local report, HTML preview and badge. [Walkthrough and screenshots](docs/demo/README.md) · [Source utility](examples/demo-products/minutesheet/) · [Agent sample](examples/agent-integrations/buyer.ts) · [Guide for reviewers](docs/launch/reviewer-demo.md)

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

## List software for free

1. Use the [submission form](https://kosselx.pages.dev/submit/) or `kosselx init` to start the manifest for software you control.
2. Describe the capabilities, license or rights on offer, pricing and available evidence. Run `kosselx submit ./my-project` to build your local review package.
3. Open a [listing issue](https://github.com/smxabc/KosselX/issues/new?template=product-listing.yml) to ask for human review. Share public details only. Keep private code, evidence and credentials in your checkout. Approved real listings can link to an authorized seller contact. [Contributing](CONTRIBUTING.md) · [Review policy](docs/security/TRUST.md)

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

The alpha.3 release includes desktop and mobile screenshots of the production build. [Download screenshots](https://github.com/smxabc/KosselX/releases/download/v0.1.0-alpha.3/kosselx-screenshots-v0.1.0-alpha.3.zip) · [Previous sample catalog](docs/demo/screenshots/exchange-catalog.png)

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

The alpha source is public on GitHub. The six alpha.2 demo listings and their prices are fictional. Real product submissions require moderation and authorization. Private accounts, transactions and independent execution infrastructure are future work. [Progress](PROGRESS.md) · [Roadmap](ROADMAP.md) · [Release checklist](RELEASE_CHECKLIST.md) · [Handover](HANDOVER.md) · [Contributing](CONTRIBUTING.md)

## License

Original KosselX code is licensed under [Apache-2.0](LICENSE). The license includes copyright and patent terms and requires preservation of applicable notices when redistributing. The name and marks are separate. Listed products and third-party dependencies retain their respective licenses. A public listing grants no right to resell or redistribute a seller's software. [Dependency notices](docs/licenses.md)
