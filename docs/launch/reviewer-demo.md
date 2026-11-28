# Review the KosselX alpha

Use the [public walkthrough](https://kosselx.pages.dev/demo/) or its [German version](https://kosselx.pages.dev/de/demo/) to show KosselX without installing anything. The demonstration uses six fictional listings. MinuteSheet is a real local converter with three author-run tests. There are no customer listings or sales to report.

## A short screen recording

1. Open MinuteSheet and inspect its two claims. CSV export has a linked author-run evidence artifact. Offline work is declared and lacks a separate functional test. [Product page](https://kosselx.pages.dev/products/minutesheet/)
2. Open the buyer workspace. Mark **Offline work** and **Data export** as required and run the match. Expand MinuteSheet’s evidence. Add **Invoice generation** to see how unmet mandatory requirements change the result. [Buyer workspace](https://kosselx.pages.dev/requests/)
3. Show the seller’s side. The submission form prepares a manifest locally. The CLI builds a review package with an HTML preview, inspection report and badge. The GitHub issue asks for public information about the proposed listing. [Submission form](https://kosselx.pages.dev/submit/) · [Listing issue form](https://github.com/smxabc/KosselX/issues/new?template=product-listing.yml)

For technical coverage, run `corepack pnpm demo` after installing the locked workspace dependencies. It runs the converter and tests, replays the fictional listing review in an isolated catalog and asks a local MCP process to find a match. [Repeatable steps](../demo/README.md) · [Protocol](../protocol/README.md) · [Source utility](../../examples/demo-products/minutesheet/)

## Downloads and feedback

Use the screenshots attached to the [GitHub release](https://github.com/smxabc/KosselX/releases/tag/v0.1.0-alpha.2) for launch coverage. Include the demo label when showing fictional offers and the author-run label when pointing to the export checks. If you find a problem, share the public route, reproduction steps and expected result in a [GitHub issue](https://github.com/smxabc/KosselX/issues/new?template=workflow-feedback.yml). Please keep private code, buyer information and credentials out of public issues.
