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

## Design verification

The desktop concept used a dark navy catalog, mint and lilac controls, a three-line headline and a floating stack of circuit boards. The production artwork is an original image generated for this marketplace and compressed into a local WebP. The three product thumbnail treatments are decorative illustrations and are independent of listing claims.

The browser inventory was empty while the Mac was locked. Headless Chromium covered the concept’s 1199 px width, a 390 px mobile viewport, and the comparison and matching results.

| Check | Observed result |
| --- | --- |
| Hero content | Source headline, supporting sentence and both action labels match the requested copy. |
| Visual balance | Tightened header and hero spacing. The hero artwork fits inside the desktop and mobile layouts. |
| Navigation and palette | Desktop links, mobile disclosure, mint primary action, lilac secondary action and navy panels follow the concept. The original wordmark icon appears beside the name. |
| Catalog and categories | Cards use reviewed fictional entries, their published price models and actual capability labels. The home page shows categories with products. The categories page exposes the full taxonomy. |
| Product and evaluation layouts | Comparison uses a semantic table, requirements uses a desktop two-column layout, and product pages surface declarations and evidence. Actual details take priority over concept placeholder content and interface mockups. |
| Interaction and accessibility | Keyboard-friendly filters, mobile menu, linked comparison, match budget and five browser-generated JSON exports were exercised. Axe reported zero WCAG 2.1 A/AA violations on home, populated comparison, populated match and submission views. |
