# KosselX v0.1.0-alpha handover

**Publication update.** The alpha source is now [public on GitHub](https://github.com/smxabc/KosselX). The [GitHub prerelease and downloadable assets](https://github.com/smxabc/KosselX/releases/tag/v0.1.0-alpha) are public. Hosted Linux CI passed. The Cloudflare Pages project has been created. The first public site deployment awaits the operator information identified below. The local review record predates publication.

**READY FOR REVIEW** — local alpha, 27 November 2026. The founder selected KosselX. The project has its own Git checkout on the Desktop. No remote repository, live site, registry release or commercial operation was created.

## 1. Executive summary
A developer can generate and inspect a manifest, prepare it for human review and understand which evidence is publishable. A buyer can find software, compare declarations, download requirements and inspect capability-specific gaps. Five clearly fictional listings demonstrate these flows across 22 supported categories and 14 capability IDs. One original CSV sample has narrowly scoped functional evidence.

## 2. Implemented functionality
**IMPLEMENTED / TESTED** — responsive marketplace, protocol 0.1.0, static report CLI, deterministic matching, HTTP SDK, stdio MCP, downloadable briefs, draft submissions and listing reports, three evidence-bound badge types, synthetic benchmark, read-only CI configuration and manual hosting runbook. English documentation includes launch drafts, ownership and evidence policy, and a removal procedure.

## 3–5. Architecture, repository and decisions
Astro prerenders the HTML and JSON resources. Node serves the production preview locally with Pages-style headers. Git stores reviewed metadata and evidence. `apps/marketplace/` contains the browser experience, `packages/` the five developer components, `catalog/` the public data, `examples/` the sample projects, `tests/` the suites and `docs/` the operating guides. No backend store or model service is required. [Architecture](ARCHITECTURE.md) · [Decisions and versions](DECISIONS.md)

## 6. Commands and actual results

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
The local runtime incurs **EUR 0 additional infrastructure cost** on the existing Mac. Initial installation downloads dependencies and a browser. An external service is unnecessary for subsequent use. Optional GitHub and Cloudflare Pages need separate confirmation and scoped accounts at publication. GitHub CLI and a read-only Wrangler account check confirmed authenticated sessions. No provider resources were created or changed. [Costs and limits](COSTS.md)

## 11–12. Install and preview
From the repository root:

```sh
corepack pnpm install --frozen-lockfile --ignore-scripts
corepack pnpm build
corepack pnpm preview
```

Open **http://127.0.0.1:4321/**. For interactive development use `corepack pnpm dev`. Specify a separate port when a preview already occupies 4321. Astro 7 can run its development server in the background; use `corepack pnpm --filter @kosselx/marketplace exec astro dev stop` to stop that server. Browser automation requires `PLAYWRIGHT_SKIP_BROWSER_GC=1 corepack pnpm exec playwright install chromium`.

## 13–16. GitHub, deployment, release and approvals
**PUBLISHED:** no. **DEPLOYED:** no public deployment. **BLOCKED:** external publication until the founder approves the items in the [single approval list](RELEASE_CHECKLIST.md#external-actions-requiring-founder-approval). The proposed namespace returned no public user, organization or repository record at the time of the check. The matching npm name also returned no record. No reservations were made.

The [deployment runbook](docs/deployment.md) covers the approved GitHub destination, public prerelease, branch protection, free Pages direct upload, staging, production smoke tests and rollback. Configure the final HTTPS origin before building public sitemap and canonical links. Verify the public revision after upload. [Launch drafts](docs/launch/README.md)

## 17. Next development priorities
The next product test is a consented pilot with actual developers and buyers using a small set of authorized products. Measure successful submission, requirement coverage and how buyers interpret missing evidence. Complete legal/operator details and the private reporting channel before a public launch. [Roadmap and targets](ROADMAP.md)
