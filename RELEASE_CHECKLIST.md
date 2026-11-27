# v0.1.0-alpha release checklist

**Publication update.** The alpha source is now [public on GitHub](https://github.com/smxabc/KosselX). The [GitHub prerelease and downloadable assets](https://github.com/smxabc/KosselX/releases/tag/v0.1.0-alpha) are public. Hosted Linux CI passed. The Cloudflare Pages project has been created. The first public site deployment awaits the operator information identified below. The local review record predates publication.

**Release target:** local alpha review. **Public status:** unpublished. **Hosting:** local preview only.

## Local gates
- [x] Review the startup budget, name and neighboring marketplaces. Namespace lookups are time-sensitive.
- [x] Inspect authorized scope, the original and new checkout, toolchain, GitHub and Cloudflare authentication and local Git state. Configure no remote.
- [x] Review manifest and evidence digests, public data, artifact paths, safe links and fictional labeling. Preserve separation between seller declaration, author-run evidence and independent reproduction.
- [x] Exercise the developer CLI and inspect its real report. Run matching, SDK and all five MCP tools.
- [x] Run Chromium journeys on desktop and mobile emulation, automated accessibility checks and static production build. Capture screenshots.
- [x] Inspect dependency licenses and advisories, CI token permissions, public files and credential scan results. [Handover](HANDOVER.md)
- [x] Confirm the clean install, local build and production distribution in an isolated checkout. [Recorded results](PROGRESS.md)

## External actions requiring founder approval

1. **Identity and legal.** Confirm public use of KosselX, operator identity, disclosures, private contact for sensitive reports, removal workflow and any applicable commercial obligations.
2. **Repository and release.** Confirm organization ownership, visibility, exact destination and release revision. Recheck availability, create the destination, configure branch protections, run hosted CI, and approve a prerelease tag only after successful review.
3. **Hosting.** Confirm the Cloudflare account, free plan, approved project and subdomain, final site origin, access policy, and rollback revision. Upload manually and verify HTTP headers, crawler configuration, links and public content at the actual deployment. [Deployment guide](docs/deployment.md)
4. **Distribution and outreach.** Separately approve any npm or MCP Registry publication and any launch announcements or direct communication.
5. **Real listings and commercial operation.** Approve listing authorization and public evidence per product. Any analytics, transactions, additional service or spending needs a separate operating decision.

To repeat the local checks use `corepack pnpm check`, `corepack pnpm benchmark`, `corepack pnpm audit` and `node scripts/release-review.mjs`. Review `git status --short --branch`, `git diff --check`, tracked files, third-party notices and the exact commit before remote publication.
