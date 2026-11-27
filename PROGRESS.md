# Alpha progress — 27 November 2026

**Current milestone: preparing the multilingual public alpha.** The founder authorized publication and identified macsConsulting as the operator. The updated marketplace now supports English, German, Spanish, French and Simplified Chinese and system, light and dark appearance. The release candidate is being checked before the first Pages upload.

The founder authorized publication. The complete source is public at [smxabc/KosselX](https://github.com/smxabc/KosselX). GitHub private vulnerability reporting is enabled. The [GitHub prerelease](https://github.com/smxabc/KosselX/releases/tag/v0.1.0-alpha) targets commit `0b3a939`. The [hosted Linux CI](https://github.com/smxabc/KosselX/actions/runs/46072418216) passed. Anonymous downloads of all three ZIPs matched the published SHA-256 checksums. The production Cloudflare Pages project exists. The approved provider information is included in the release candidate. The milestone below records the original local acceptance before publication.

**Local acceptance record.** KosselX is the founder-selected name. The Desktop checkout is the current project. The earlier working directory was preserved. The repository has no remote. The founder has not authorized a public launch.

## Completed

- Inspected the dedicated environment, Node 24.21.0, pnpm, Git, worktrees, authenticated GitHub CLI and read-only Cloudflare account status. Reviewed named competitors and overlapping standards before implementation.
- Built the marketplace, protocol 0.1.0, Verify CLI, matching engine, TypeScript SDK and local read-only MCP server. Scope and decisions are recorded in [Architecture](ARCHITECTURE.md) and [Decisions](DECISIONS.md).
- Prepared five fictional manifests, 22 categories, 14 capability IDs, one reviewed author-run CSV evidence artifact, example reports and three reproducible badges. Browser submissions, requirements and listing reports are local downloads.
- Added the synthetic benchmark, launch drafts, GitHub submission templates, CI, legal/trust documents, cost estimates, manual deployment/rollback guide and screenshots.

## Verification record

| Area | Actual result |
|---|---|
| Fresh install | Copied the staged release source to an isolated macOS arm64 directory without dependencies. Installed with the frozen lockfile, install scripts disabled and a fresh package store. |
| Code checks | Biome lint passed with warnings treated as errors. Strict TypeScript and Astro checks passed. |
| Tests | 42 Vitest cases passed across six files. 14 Playwright tests passed across Chromium desktop (1440×960) and mobile emulation (390×844). Browser smoke covered all 16 page types. Automated WCAG checks found no violations on the seven tested routes per viewport. |
| Production distribution | Both builds produced 63 byte-identical public files under the same local configuration. The release check verified 857 internal references and the exact public evidence digest. |
| Developer | Actual init, validate, verify and report commands succeeded. The isolated notes example passed its two functional tests. Its static report keeps functional coverage separate. |
| Buyer and submission | Searched Bayline, compared products, exposed a planned capability as missing, exported a validated listing draft, matched a request and downloaded a reusable JSON brief. No-JS local forms were inert. |
| Agent | External HTTP client used the SDK against production preview. A real subprocess client negotiated local stdio MCP and exercised all five tools. Oversized responses, malformed inputs, unsafe IDs and invalid manifests were rejected in tests. |
| Evidence | The Ledgerleaf CSV fixture passed two assertions. Its manifest, report and reviewed digest agree. A separate clean-qa fixture with harmless HTML in its description rendered as literal text and created no injected element. |
| Benchmark | Seven synthetic manifests, eleven requests, fourteen audited pairs. Top result or correct abstention counts were 4/11 keyword, 9/11 structured and 11/11 evidence-aware. The separate checkout reproduced the input digest and counts. |
| Dependencies, licenses and CI | Final registry audit reported zero known advisories. Generated notices cover the actual browser and CLI bundles. Inspected pinned Actions, read-only permissions, lack of deployment/secrets and isolated hosted runners. Hosted CI has not run. |
| Source and release review | Reviewed the staged file inventory and diff, checked whitespace, scanned tracked text for common credentials and checked public routes, links and demo labels. Pattern scan found no matches. |
| Normal entry points | The production preview serves HTTP 200 on loopback. Checked the Astro development command separately and retrieved the homepage, catalog, schema, raw manifest and evidence at their documented URLs. |

## Integration errors and fixes

- A workspace dependency initially attempted a public registry lookup. Internal dependencies now use workspace links and commands select the pinned pnpm through Corepack.
- Upgraded the vulnerable Ajv resolution and retested all callers.
- Resolved an Astro build path error by generating responses from imported data with review validation at configuration time. Changed trailing-slash handling after checking actual JSON endpoints on the development server.
- Bound drafts to local handlers before enabling form controls. Scoped badges to reviewed manifest and artifact digests. Checked the production CSP in Chromium.
- The first Playwright install automatically cleaned an older shared browser revision. Restored the same revision and documented the garbage-collection opt-out for subsequent installations.
- Release candidates include actual third-party license texts and exclude internal module inventory paths.

## Gates recorded at local acceptance

**BLOCKED for public publication** pending the decisions in the [release checklist](RELEASE_CHECKLIST.md#external-actions-requiring-founder-approval). Public deployment, organization creation, package publication, external outreach, real listings, transactions and independent audits have not occurred.

Next local product work is pilot preparation with a consenting developer and buyer, an authorized real manifest, and a specific buyer task. Approval of operator details and the intended destinations precedes external activity. [Handover](HANDOVER.md) · [Screenshots](docs/screenshots)
