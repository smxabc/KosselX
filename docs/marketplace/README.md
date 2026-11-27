# Marketplace

The marketplace is a static Astro site using the reviewed catalog. The root workspace builds the site, generates the versioned API and schemas, and provides a local preview with the configured security headers.

```sh
pnpm build
pnpm preview
```

Use `pnpm dev` for UI development. Test the deployed headers and final static assets with the workspace build and preview.

| Flow | Routes |
| --- | --- |
| Discovery | `/`, `/explore/`, `/categories/`, `/products/{id}/` |
| Evaluation | `/compare/`, `/match/` |
| Local drafts | `/submit/`, `/requests/`, `/report/` |
| Developer guidance | `/developers/`, `/docs/protocol/`, `/docs/verify/`, `/docs/agents/` |
| Project information | `/about/`, `/roadmap/`, `/legal/` |

Search and compare state can be linked using URL parameters. Requirements, buyer requests, draft product manifests and listing reports stay within the browser until downloaded. Draft controls become active after the local handler is installed. The forms use the HTML dialog method to prevent native network submission. Matching uses explicit capability priorities, budget, deployment, license, hosting, technology and support constraints. Both the match and buyer request pages use the same constraint fields and matching engine. The buyer request can also be downloaded directly as a requirements object. The optional description is included for context. Comparison downloads include the selected catalog records. A listing draft still needs completed evidence and review.

The site name, tagline and routes are managed in `apps/marketplace/src/lib/site.ts`. Set `PUBLIC_SITE_URL` to the approved site origin when building to emit absolute canonical links. `PUBLIC_REPOSITORY_URL` adds the approved repository link to the submission guide. Both settings are optional.

Product detail pages expose Product microdata. Fictional products include an explicit fictional property and carry no structured sales offer. [Schema.org Product](https://schema.org/Product)

## Languages and appearance

English pages start at the root. German, Spanish, French and Simplified Chinese use `/de/`, `/es/`, `/fr/` and `/zh/`. The header opens the same page in the selected language, including the search or comparison parameters in its URL. Human-readable buyer and developer pages are generated at build time. Machine resources retain a single canonical address and stable identifiers. The developer reference files in the source repository are in English.

The appearance selector follows the system by default. An explicit choice of light or dark is remembered on the current device. The site serves the theme script, illustrations, fonts and translation assets from its own origin. No translation API is required. The theme-specific hero illustrations are decorative. Product facts and evidence remain visible as text.
