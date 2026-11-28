# Alpha progress

## Alpha.3 live catalog · 28 November 2026

The production catalog accepts free listing requests for real software. Its website and APIs contain only reviewed authorized entries. The launch catalog is empty while it awaits its first approved listing. Buyers can prepare and download private requirements. The source repository retains fictional fixtures for reproducibility, and the previous public demo route leads to the live catalog.

**PUBLISHED · DEPLOYED.** The public `v0.1.0-alpha.3` tag and Cloudflare Pages production deployment `42b01d85-266f-47d9-8439-eedfe78db35f` use commit `bc95e544e5063627f17b9fb23c2cedc305874f8f`. Hosted CI passed lint, types, 70 unit and integration cases, 68 browser cases, four additional production-profile browser cases, the local workflow and the synthetic benchmark. Anonymous HTTP checks matched all 75 sitemap pages and seven core assets to the release files. Five obsolete listing endpoints return HTTP 404 and five demo entry points redirect to the marketplace. The German submission route and buyer brief download worked in live Chromium at 1,440 and 390 px. Fresh public downloads of all three ZIPs matched the published SHA-256 checksums. The release uses the existing free hosting project. [GitHub prerelease](https://github.com/smxabc/KosselX/releases/tag/v0.1.0-alpha.3) · [Hosted CI](https://github.com/smxabc/KosselX/actions/runs/46157394702) · [Marketplace](https://kosselx.pages.dev/)

## Alpha.2 release build · 28 November 2026

The founder approved a public alpha release to the existing GitHub repository and Cloudflare Pages project with zero added infrastructure cost. The launch revision adds a photographic optical render, the guided MinuteSheet browser demo, two executable example searches and GitHub templates for listing review and feedback. Each of the six listings is fictional. Developer tests and the static inspection report remain separate.

The production-configured check passed 68 unit/integration cases and 68 desktop/mobile browser cases. The build has 260 static files and 140 localized HTML routes. The registry audit reported no known vulnerabilities. The walkthrough can be used without a local installation. [Launch resources](docs/launch/README.md)

**PUBLISHED · DEPLOYED.** The tag points to `f8cbf4745473463978ead7df06a478acd631670d`. Hosted Linux CI passed the same suite and ran the walkthrough and benchmark. Cloudflare Pages production deployment `068352a4-e9ef-4416-9542-57e698963904` serves the build. Anonymous checks covered all 140 sitemap pages, the six-product catalog, CORS, CSP, exact bytes for six published assets, and both buyer scenarios in Chromium. The standalone ZIPs were extracted and exercised locally. The first build directory gained duplicate files in the synchronized checkout. An isolated rebuild from the tagged source produced exactly 260 files and matched the intended release bytes. This build replaced the initial deployment and website archive. Fresh anonymous release downloads match SHA256SUMS.txt.

GitHub lists the approved public website and accepts free listing proposals and workflow feedback. The reviewer shortlist and announcement copy support an organic launch. External reviews and commercial activity remain pilot milestones. The release used the public standard GitHub runner and the existing static Pages project at EUR 0 added infrastructure cost. [GitHub prerelease](https://github.com/smxabc/KosselX/releases/tag/v0.1.0-alpha.2) · [Hosted CI](https://github.com/smxabc/KosselX/actions/runs/46155235493) · [Production deployment](https://068352a4.kosselx.pages.dev)


## Transparent navigation and page spacing · 28 November 2026

The shared header is transparent at the top and gains a translucent surface as the page scrolls. Appearance and language use labeled icon menus with a check mark for the active choice. On compact screens both controls sit inside the main menu. Language switching preserves the current route, search and fragment. Desktop controls remain in the toolbar. It stays in place on desktop and mobile. The compact menu uses native disclosure controls, closes on Escape or outside interaction and restores focus after Escape. The homepage, marketplace and inner pages have wider vertical spacing and short entry or scroll effects that follow the device's motion preference. The public interaction reference was [macsLoop](https://macsloop.de/).

The integrated browser confirmed the mobile route from the menu to the marketplace and the sticky header while scrolling. The German screenshots show the homepage in dark mode, the marketplace in light mode and the open mobile menu. Fifty viewport and language combinations fit without horizontal overflow. The complete check passed the production build, 68 unit and integration tests and 62 Chromium desktop and mobile tests.

## Motion and controls · 28 November 2026

The local alpha has a diffraction-inspired light field, clearer primary and secondary actions and round icon controls. The product index rotates only on request. It pauses on manual navigation, when the listing link receives focus or hover, and when the page is hidden. Reduced-motion preferences disable rotation and decorative transitions. Desktop navigation stays in view while the mobile layout scrolls naturally. The interaction reference was the publicly rendered [macsLoop homepage](https://macsloop.de/).

The integrated browser confirmed play and pause, manual selection and navigation to buyer requests. The production build, 68 unit and integration tests and 58 Chromium desktop and mobile cases passed. The German page was checked at eight widths from 300 to 1,440 px. Theme colors now switch immediately after the contrast check detected a transient low-contrast state during interpolation.

## Exchange interface · 28 November 2026

**IMPLEMENTED · TESTED · READY FOR REVIEW.** The six demo products now have original, reproducible wire illustrations in the interactive index, product pages, catalog and self-contained sharing cards. The light theme uses paper and cobalt. The dark theme uses ink and periwinkle. Both use a locally served typeface, localized icon controls and a static alternative for reduced motion. The buyer sees gaps and evidence immediately and can expand supporting match details. [Desktop, mobile and catalog screenshots](docs/demo/README.md)

- Ran the production build, type checks, 68 unit/integration tests and 56 browser cases covering desktop and mobile. The suite exercises localized search, comparison, private matching, downloads, theme switching, keyboard product selection, reduced motion, no-script navigation and automated accessibility on the tested routes.
- Checked all five language layouts across eight header widths from 300 to 1,440 px, with 44 px minimum visible header targets. Adjusted the breakpoint for longer translated labels. All four non-English translation inventories are complete.
- A private-brief regression caught image requests triggered when calculating matches. Result status now uses local inline symbols. The regression observes requests with their correct receiver and requires zero requests during the interaction.
- The sharing-card check also detected an internal SVG fragment link from the hero glow. Embeds now use the smaller illustrated print variant, which contains no link or embedded image and can be hosted on its own.
- The static build includes 135 human-readable routes. Browser captures in the walkthrough show the redesigned candidate. The public alpha.1 site is a separate deployment. Publication of this revision remains an external decision.

## Strategic extension — local candidate v0.1.0-alpha.2

**READY FOR REVIEW locally.** The alpha.2 candidate adds the working MinuteSheet fixture as a sixth fictional listing. A developer can produce a six-file submission packet. A buyer can match a private brief against explicit commercial rights and reviewed evidence. A separate MCP client reaches the same result. The existing public alpha.1 still serves five fictional products. [Strategy](docs/strategy/founding-extension.md) · [Demo and screenshots](docs/demo/README.md)

| Candidate gate | Observed result |
| --- | --- |
| Clean install and suite | Installed the frozen lockfile in a separate directory using the existing package cache with downloads and lifecycle scripts disabled. `corepack pnpm check` passed lint, type checks, 68 unit/integration cases in 11 files and 52 Chromium cases across desktop and mobile emulation. |
| Static delivery | With a configured test origin, the production build produced 135 human-readable URLs and 235 static files. The release scan checked 6,790 internal HTML references and both reviewed functional evidence digests. All four translation inventories had zero missing entries. The development server served the German product page, offer JSON, static report and German SVG card successfully. |
| Reproducible journey | `corepack pnpm demo` passed the converter's three first-party tests, created a fresh review packet, replayed the pinned fictional admission and compared the buyer and MCP results. Invoice generation produced an unmet requirement. The reference SDK retrieved the reviewed static report and checked its bytes and the manifest bytes. |
| Benchmark and security | The clean run reproduced the 4/11, 9/11 and 11/11 top-result or abstention counts on eleven synthetic briefs. The package audit reported no known advisories. A pattern scan of the configured public build found no private checkout paths or known credential patterns. |
| Recoveries | Resolved the macOS temporary-directory alias before creating the demo workspace, preserving Verify's symlink checks. Passed the validated checkout root into server-side Astro rendering so relocated build modules resolve the reviewed catalog. |
| Next external milestone | Obtain a release decision for alpha.2 and recruit a consenting developer and buyer for the private pilot. Human onboarding time, external adoption and the first attributable sale remain unmeasured. No hosted CI run, new public release or hosting deployment occurred for this candidate. [Pilot evidence](docs/strategy/pilot-validation.md) |


**Previous release — PUBLISHED / DEPLOYED.** [Public website](https://kosselx.pages.dev/) and [GitHub releases](https://github.com/smxabc/KosselX/releases). The Web UI ships in five languages with light, dark and system appearance. The founder approved the operator details from macsConsulting. GitHub private vulnerability reporting is enabled.

## Original alpha baseline

The first release and all three downloadable ZIPs were verified against the [original release](https://github.com/smxabc/KosselX/releases/tag/v0.1.0-alpha) and [hosted CI](https://github.com/smxabc/KosselX/actions/runs/46072418216). The following initial acceptance record predates the multilingual release.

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

## Next product milestone

A moderated pilot with consenting developers and buyers, authorized real manifests and explicit buyer requirements. The [release checklist](RELEASE_CHECKLIST.md) lists the outstanding commercial and distribution decisions.

## Multilingual public release

A clean Node 24.21.0 checkout with the frozen lockfile passed strict type checks and 45 unit and integration tests. The production build generated 100 human-readable URLs, five 404 pages and common machine-readable assets. All four translation inventories reported zero missing entries in the production configuration. The package audit found no known advisories at release review.

The first deployment passed the 100-URL HTTPS sweep, including language metadata, canonical links, operator notice and GitHub submission. The public catalog, schema, evidence, scripts, styles and theme illustrations matched the checked static files. Seven actual browser captures are in [screenshots](docs/screenshots). A live browser run exposed an early-input race missed by the initial 36 local cases. The fix preserves filters entered while scripts load and a deliberate delayed-script regression covers desktop and mobile. The public prerelease records the final test result and deployment revision. [Releases](https://github.com/smxabc/KosselX/releases)

After the fix, the full local production-configured suite passed 45 unit/integration tests and 38 browser cases. Both browser sizes passed the delayed-script regression.
