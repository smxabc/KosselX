# KosselX release and deployment

The alpha builds a static site and JSON API in `apps/marketplace/dist/`. The bundled local verifier, SDK and stdio MCP server remain repository artifacts. CI checks repository changes. The founder separately authorizes any remote write, release or site upload.

## CI and branch protection

The workflow runs on pushes and pull requests to `main` and on manual dispatch. A single standard GitHub-hosted Ubuntu job uses Node 24.21.0, the pinned pnpm version and lockfile, and Chromium. `corepack pnpm check` runs lint, type checks, tests, the catalog and site build, and Playwright. The job also runs the synthetic benchmark. The checkout token is read-only and checkout credentials are discarded. The workflow uses full action commit SHAs and the runner's temporary filesystem. [CI workflow](../.github/workflows/ci.yml), [GitHub secure use](https://docs.github.com/en/actions/reference/security/secure-use)

After the founder confirms the destination repository and enables CI, identify the check name from a successful run. If supported by the repository plan, ask the repository administrator to protect `main` with pull requests, a human review and that required check. Prevent force pushes and branch deletion. Review changes to workflow files, dependencies and the listing ledger explicitly. [Protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)

## Prepare a release candidate

1. Export the intended revision to a clean local directory outside file synchronization. Confirm Node 24.21.0 and use the pinned lockfile. Record the exact commit, scope of the release, catalog review state and fallback revision.
2. Run the checks and benchmark. Run the local preview and exercise filtering, the Bayline booking and export gap, mobile and desktop layout, draft downloads, the API, and local agent discovery. [Contributor checks](../CONTRIBUTING.md), [Agent checks](agents/README.md)
3. Review `apps/marketplace/dist/` before sharing it. Include the static site only, with `_headers`, pages, assets, schemas and JSON endpoints. Keep local reports and evidence private unless approved for publication.
4. Draft the changelog and release notes with the tested scope and open limitations. The founder confirms the exact repository, commit, visibility, release tag and destination before publishing. Inspect existing repository contents and tags before making remote changes. [Release draft](launch/github-release.md)
5. After clearance, push the approved revision through the agreed branch flow, verify the remote CI result and create the approved prerelease tag and GitHub release for that commit. Check the release page and linked files. A GitHub release and a website deployment are separate actions.

## Local preview

Use an unconfigured build for local evaluation. Without `PUBLIC_SITE_URL`, the build produces a loopback sitemap and a restrictive `robots.txt`. This robots directive controls crawler guidance only.

```sh
env -u PUBLIC_SITE_URL -u PUBLIC_REPOSITORY_URL corepack pnpm check
corepack pnpm preview
```

Open `http://127.0.0.1:4321/`. For validation of the generated files, inspect `/api/v1/products.json`, `/schemas/kosselx.schema.json` and `/manifests/bayline/kosselx.json`. The local preview binds to loopback.

## Optional Cloudflare Pages Direct Upload

This path is available for founder review. Before any hosted preview or production upload, confirm the Cloudflare account, approved Direct Upload project, build revision, visibility and upload scope. A new Direct Upload project can expose its production URL during creation. Until those details are approved, use the local preview. The dashboard path uses a prebuilt artifact and no repository integration. [Cloudflare Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/), [Costs and limits](../COSTS.md)

### Staging

1. Build from the approved revision with both public environment variables unset. Preserve the build artifact and record the commit.
2. If staging is authorized, use an existing approved Direct Upload project with verified preview access controls. In Cloudflare Pages select **Create a new deployment**, choose **Preview** and enter the approved preview branch name. Upload the contents of `apps/marketplace/dist/`. Keep the branch and generated URL in the release record.
3. Check preview access with an unauthenticated session and confirm the founder can open the preview. Cloudflare preview URLs are public by default. Its preview Access policy governs preview URLs separately from the project's production site. Verify the actual route and access scope before uploading content intended for private review. [Cloudflare previews](https://developers.cloudflare.com/pages/configuration/preview-deployments/)

### Public release

Set both values only after the founder approves the exact HTTPS origin and public repository URL. The public alpha uses the following configuration.

```sh
PUBLIC_CATALOG_MODE=live \
PUBLIC_SITE_URL='https://kosselx.pages.dev' \
PUBLIC_REPOSITORY_URL='https://github.com/smxabc/KosselX' \
corepack pnpm build
PUBLIC_CATALOG_MODE=live corepack pnpm e2e tests/browser/live-catalog.spec.ts
```

Confirm the generated sitemap uses the approved origin, the repository link points to the approved repository and `robots.txt` declares the intended sitemap. Create the archive and upload from the same isolated `dist` directory. Compare the reviewed file count with the upload and retain its digest with the release record. Verify checksums again from fresh downloads after publishing. In the approved Direct Upload project, choose **Production** for a new deployment and upload that artifact. Capture the deployment ID, live URL, commit and previous production deployment ID.

On the live URL, check TLS, the home and submission pages, mobile and desktop interactions, private brief download and the JSON API. When reviewed listings are present, check their detail pages, match results and manifest downloads. Confirm the deployed revision and expected cache behavior with a fresh session. Inspect the Content-Type, Content-Security-Policy, X-Content-Type-Options and CORS headers on their intended routes. Recheck sitemap, robots and repository links.

The public project uses Pages Direct Upload with production branch `main`. From `apps/marketplace/` in the checked revision, run the following with authenticated Wrangler 4.169.0 and the reviewed production artifact.

```sh
WRANGLER_SEND_METRICS=false npx --yes --package=wrangler@4.169.0 -- wrangler pages deploy dist --project-name kosselx --branch main --commit-hash "$(git rev-parse HEAD)"
```

### Rollback

After the founder approves a rollback, use the Cloudflare project's deployment history to select a retained known-good **production** deployment and confirm **Rollback to this deployment**. A preview deployment cannot serve as the rollback target. If the target has expired, redeploy its archived approved artifact. Record the restored revision and run the live checks again. The first production upload has no previous deployment. Agree on a recovery route before publishing it. [Cloudflare rollbacks](https://developers.cloudflare.com/pages/configuration/rollbacks/)
