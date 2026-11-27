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
| Sharing | `/publishers/{id}/`, `/cards/{locale}/{id}.svg` |
| Developer guidance | `/developers/`, `/docs/protocol/`, `/docs/verify/`, `/docs/agents/` |
| Project information | `/about/`, `/roadmap/`, `/legal/` |

Search and compare state can be linked using URL parameters. Requirements, buyer requests, draft product manifests and listing reports stay within the browser until downloaded. Draft controls become active after the local handler is installed. The forms use the HTML dialog method to prevent native network submission.

**Buyer requests.** Start a private buyer request from the homepage. Set mandatory capabilities and constraints such as deployment, rights type or a budget with its own billing period. An optional description adds context to the export. Both the request and match pages evaluate structured fields in the browser. When zero products qualify, the results show the closest entry's unmet mandatory requirements and offer a local download. Each entry retains its own gaps and evidence. The brief is a requirements JSON object that can be reused by the matcher or shared directly by the buyer.

**Prices and rights.** Comparison and detail pages display price, rights type, rights disclosure and the license identifier separately. Fictional examples are labelled on both surfaces. Comparison downloads include the selected catalog records, including any commerce extension. Listings with functional evidence receive catalog ranking credit only for passing reviewed artifacts attached to the current product version. A listing draft still needs completed evidence and review.

**Product cards.** Open a product and use **Download card (SVG)** and **Copy embed HTML**. Save the SVG next to the page embedding it or update the image path to point to your own assets. The SVG is a static image with the product name and listing type. The snippet loads the image from the publisher's own site and opens the catalog listing on click with the referrer suppressed. It requires no KosselX resource request on render, script, iframe or tracking tag. A Markdown link can wrap the same locally hosted image. The listing also links to a publisher page with that publisher's reviewed entries.

The site name, tagline and routes are managed in `apps/marketplace/src/lib/site.ts`. Set `PUBLIC_SITE_URL` to the approved site origin when building to emit absolute canonical links. `PUBLIC_REPOSITORY_URL` adds the approved repository link to the submission guide. Both settings are optional.

Product detail pages expose Product microdata. Fictional products include an explicit fictional property and carry no structured sales offer. [Schema.org Product](https://schema.org/Product)

## Languages and appearance

English pages start at the root. German, Spanish, French and Simplified Chinese use `/de/`, `/es/`, `/fr/` and `/zh/`. The header opens the same page in the selected language, including the search or comparison parameters in its URL. Human-readable buyer and developer pages are generated at build time. Machine resources retain a single canonical address and stable identifiers. The developer reference files in the source repository are in English.

The appearance selector follows the system by default. An explicit choice of light or dark is remembered on the current device. The site serves the theme script, illustrations, fonts and translation assets from its own origin. No translation API is required. The theme-specific hero illustrations are decorative. Product facts and evidence remain visible as text.
