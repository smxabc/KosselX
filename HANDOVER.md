# KosselX alpha handover

## Current public release · v0.1.0-alpha.3

**PUBLISHED · DEPLOYED.** Developers can submit real software for free human review. The public catalog and API publish approved listings and are empty at launch. The seller handles orders and payments through their approved site. Buyers can create and download requirements privately. Build with `PUBLIC_CATALOG_MODE=live` and the canonical GitHub and Pages URLs for production. Use `corepack pnpm demo` to reproduce the sample workflow. [Submit software](https://kosselx.pages.dev/submit/) · [GitHub prerelease](https://github.com/smxabc/KosselX/releases/tag/v0.1.0-alpha.3) · [Verification record](PROGRESS.md)

## Previous public release · v0.1.0-alpha.2

**PUBLISHED · DEPLOYED.** The [GitHub prerelease](https://github.com/smxabc/KosselX/releases/tag/v0.1.0-alpha.2) adds a sixth fictional listing for the runnable MinuteSheet converter. Run `corepack pnpm demo` after installing workspace dependencies to follow a developer through local submission, an isolated catalog decision, private buyer matching and an external MCP comparison. `corepack pnpm demo --keep` preserves the offline preview and report. [Walkthrough and actual screenshots](docs/demo/README.md)

The redesigned local interface also has a keyboard-operated visual index, individual product illustrations and locally hosted typography. Its latest complete suite passed 68 unit/integration and 56 browser cases. [Redesign screenshots](docs/demo/README.md)

At the strategic implementation milestone, a clean, frozen offline install from the existing cache passed lint, type checks, 68 unit/integration tests, the production build and 52 desktop/mobile browser cases. The demo ran three additional first-party functional tests. The 235-file build supports five languages. The SDK verified the exact bytes of MinuteSheet's static report and manifest. Commercial rights, seller-contact review, evidence-aware matching and optional evaluation providers are documented in the [architecture](ARCHITECTURE.md) and [protocol guide](docs/protocol/INDEPENDENT_CATALOG.md). [Current verification record](PROGRESS.md)

The release uses static files and standard browser APIs. Local CLI and MCP examples run on the existing CPU. Additional infrastructure cost was EUR 0. The next pilot needs real participants, consent and an authorized listing. External demand, a timed human submission and an attributable sale remain open. Hosted CI passed for the exact release tag. The historical deployment contains the walkthrough and six fictional products. [Archived walkthrough](https://068352a4.kosselx.pages.dev/demo/) · [Pilot evidence](docs/strategy/pilot-validation.md) · [Release gates](RELEASE_CHECKLIST.md)

## Public baseline · v0.1.0-alpha.1

**PUBLISHED / DEPLOYED** — [source and releases](https://github.com/smxabc/KosselX/releases), [public marketplace](https://kosselx.pages.dev/). The public alpha is operated by macsConsulting. English, German, Spanish, French and Simplified Chinese are available throughout the marketplace. The header offers system, light and dark appearance.

## 1. Executive summary
A developer can generate and inspect a manifest, prepare it for human review and understand which evidence is publishable. A buyer can find software, compare declarations, download requirements and inspect capability-specific gaps. Five clearly fictional listings demonstrate these flows across 22 supported categories and 14 capability IDs. One original CSV sample has narrowly scoped functional evidence.

## 2. Implemented functionality
**IMPLEMENTED / TESTED** — responsive marketplace, protocol 0.1.0, static report CLI, deterministic matching, HTTP SDK, stdio MCP, downloadable briefs, draft submissions and listing reports, three evidence-bound badge types, synthetic benchmark, read-only CI configuration and manual hosting runbook. English documentation includes launch drafts, ownership and evidence policy, and a removal procedure.

## 3–5. Architecture, repository and decisions
Astro prerenders the HTML and JSON resources. Node serves the production preview locally with Pages-style headers. Git stores reviewed metadata and evidence. `apps/marketplace/` contains the browser experience, `packages/` the five developer components, `catalog/` the public data, `examples/` the sample projects, `tests/` the suites and `docs/` the operating guides. No backend store or model service is required. [Architecture](ARCHITECTURE.md) · [Decisions and versions](DECISIONS.md)

## 6. Commands and actual results

The following table records the original alpha baseline. The current multilingual production checks are recorded in [Progress](PROGRESS.md).

| Check | Observed locally |
|---|---|
| `corepack pnpm install --frozen-lockfile --ignore-scripts` | Completed in a fresh staged-source checkout on macOS arm64 with a new package store, using Node 24.21.0 and pnpm 10.34.9. |
| `corepack pnpm check` | Lint and strict type checks passed. Vitest passed 42 tests in six files. Playwright passed 14 tests across desktop and mobile emulation. |
| Browser coverage | The 16 required page types rendered at 1440×960 and 390×844, with no recorded application console errors in the route sweep. Seven core pages per viewport had no automated axe WCAG 2.0/2.1 A/AA violations. The checks also covered emitted CSP/CORS, matching gaps, the review draft, export/replay and inert drafts with JavaScript disabled. |
| `corepack pnpm build` | 20 browsable HTML routes plus the 404 page. The distribution contained 63 files. The release check verified 857 internal HTML references and the published fixture digest. |
| `corepack pnpm benchmark` | Expected first result or abstention on 11 synthetic cases: keyword 4, structured 9, evidence-aware 11. Both structured methods detected all five audited missing mandatory requirements. |
| `node examples/verification/reproduce.mjs` | Created and validated a local ten-dimension report and rendered its static findings. The tiny notes module also passed its two separately executed authored tests. |
| `node --experimental-strip-types examples/demo-products/ledgerleaf/check.ts` | Both CSV fixture assertions passed. Source and test hashes match the approved receipt. |
| SDK and MCP | A live loopback HTTP example loaded, searched and compared products. An external stdio SDK client discovered and called all five tools and exercised rejected inputs. |
| `corepack pnpm audit` | No known advisories in the final resolved graph at the time of the check. The initial Ajv advisory was resolved and retested. |

The detailed execution record, including failures fixed during integration, is in [Progress](PROGRESS.md). [Screenshots](docs/screenshots) · [Benchmark data](docs/benchmark/results.md)

## 7. Security findings
No credential pattern was detected in the tracked release material during the local review. The static CLI limits filesystem access and redacts report output. A release digest binds approved manifests and evidence to exact bytes. Draft controls stay inactive until local handlers are installed. The static site serves a restrictive content security policy, and public CI has no deploy step or stored checkout credential. Open-source dependency notices are generated from actual bundled code. These checks cover the documented alpha threat model. Independent security audit: **NOT IMPLEMENTED**. [Security model](docs/security/THREAT_MODEL.md) · [Notices](docs/licenses.md)

## 8. Known limitations
- Five fictional listings. Ledgerleaf's two author-run assertions cover a tiny CSV export module. Each other declaration still needs evidence appropriate to its scope.
- The benchmark is synthetic. Its two deliberately introduced evidence ties do not predict real procurement outcomes.
- Matching requires structured inputs. Text descriptions travel with downloaded briefs. The matcher compares declared prices and cannot infer unknown costs, taxes, exchange rates or availability.
- Chromium mobile emulation and automated axe checks do not replace Safari, real-device, keyboard-only or screen-reader acceptance by target users.
- Accounts, payments, real independent verification environments, seller contact and private submission storage are **NOT IMPLEMENTED**. Provider-specific agents and hosted MCP were not exercised.

## 9–10. Infrastructure costs and required external services
The local runtime incurs **EUR 0 additional infrastructure cost** on the existing Mac. Initial installation downloads dependencies and a browser. An external service is unnecessary for subsequent use. Public delivery uses a GitHub repository, standard hosted Linux CI, and direct static upload to Cloudflare Pages. [Costs and limits](COSTS.md)

## 11–12. Install and preview
From the repository root:

```sh
corepack pnpm install --frozen-lockfile --ignore-scripts
corepack pnpm build
corepack pnpm preview
```

Open **http://127.0.0.1:4321/**. For interactive development use `corepack pnpm dev`. Specify a separate port when a preview already occupies 4321. Astro 7 can run its development server in the background; use `corepack pnpm --filter @kosselx/marketplace exec astro dev stop` to stop that server. Browser automation requires `PLAYWRIGHT_SKIP_BROWSER_GC=1 corepack pnpm exec playwright install chromium`.

## 13–16. GitHub, deployment, release and approvals
The founder approved the public GitHub repository, website and operator notice. The production origin is https://kosselx.pages.dev and the repository is https://github.com/smxabc/KosselX. See the [release checklist](RELEASE_CHECKLIST.md) for remaining decisions.

The [deployment runbook](docs/deployment.md) covers the approved GitHub destination, public prerelease, branch protection, free Pages direct upload, staging, production smoke tests and rollback. Configure the final HTTPS origin before building public sitemap and canonical links. Verify the public revision after upload. [Launch drafts](docs/launch/README.md)

## 17. Next development priorities
The next product test is a consented pilot with actual developers and buyers using a small set of authorized products. Measure successful submission, requirement coverage and how buyers interpret missing evidence. [Roadmap and targets](ROADMAP.md)
