# Contributing to KosselX

KosselX is a local alpha. Software, documentation, protocol and fictional fixture changes can be tested in a checkout. The founder approves the public repository, release destination and any real listing.

## Run the checks

Use Node 24.21.0 and Corepack. The workspace pins pnpm in `package.json`.

```sh
corepack pnpm install --frozen-lockfile --ignore-scripts
PLAYWRIGHT_SKIP_BROWSER_GC=1 corepack pnpm exec playwright install chromium
corepack pnpm check
corepack pnpm benchmark
```

`check` runs lint, TypeScript and Astro checks, unit tests, the static build and Chromium tests. The build validates the catalog and generates the marketplace, schemas and JSON API. GitHub's ephemeral Ubuntu runner installs Chromium and its system packages. Local browser setup above installs Chromium without modifying system packages.

Start from the intended `main` revision, make a short-lived branch and keep one change per pull request. Record what you tested and any open verification. Changes to checks, workflows, dependencies, catalog review records or release documentation need explicit review of those files. Use the [release runbook](docs/deployment.md) for the branch rules and handoff.

## Prepare a product listing

1. Work in a project you own or have permission to describe. Download a local draft from the marketplace or create `kosselx.json` with Verify. Use the [protocol](docs/protocol/README.md) to complete capability statuses, evidence, price, license, deployment and operating constraints.
2. Run local validation and self-inspection in that checkout. Review the manifest and report for values that can be made public. Attach only scoped, authorized evidence through the agreed private channel. [Verify instructions](docs/verify/README.md)
3. When submissions open, a reviewer confirms the publisher's authority and scopes any evidence or external demo review. A public listing discussion can describe the workflow and ask about review. Ownership declarations and static reports are inputs to this review.
4. An authorized maintainer puts the approved manifest in `catalog/products/<id>.json` and records its SHA-256 in `catalog/reviewed.json`. Use the approved scope `fictional-demo` or `authorized-listing`. Compute the digest from the exact bytes in the file with `shasum -a 256 catalog/products/<id>.json`.
5. Run `corepack pnpm catalog` and `corepack pnpm check`. Inspect the listing text, downloadable manifest, comparison, match results, evidence endpoint and MCP response. The founder approves the exact revision before any release. [Review policy](docs/security/TRUST.md)

Use synthetic fixtures for tests and public examples. Discuss sensitive issues through the private channel in the [security policy](SECURITY.md). Community participation follows the [code of conduct](CODE_OF_CONDUCT.md).
