# KosselX v0.1.0-alpha.2

KosselX is an open software exchange for developers who want their products discovered by capability, price, license and evidence. Listing review is free during the alpha.

## Try the workflow

Start with the [archived alpha.2 walkthrough](https://068352a4.kosselx.pages.dev/demo/). Describe a buyer who needs to export time totals and work offline. MinuteSheet matches the declared requirements. Its author-run test covers CSV export, and the result reports the missing functional evidence for offline work. Add invoice generation to see an unmet requirement. Compare MinuteSheet and Fieldnote or save a buyer brief for private use.

The six sample listings and their prices are fictional. The MinuteSheet converter and its three author-run functional tests are reproducible from the checkout.

## What changed

- Prepare a local listing review package with a validated manifest, static inspection report, offline preview and badge. The verifier scans your project locally and leaves untested capabilities marked accordingly.
- Compare software licenses, subscriptions and project acquisitions. The catalog can link to an authorized seller contact after human review. Checkout and payments are outside this alpha.
- Explore the marketplace in five languages, with an optical 3D render, an interactive product index, light and dark themes and keyboard-accessible navigation.
- Retrieve product manifests, reports and capability evidence through the static API. The walkthrough exercises deterministic matching through a separate read-only MCP process.

## Run the same scenario locally

Use Node 24.21.0 and Corepack. Clone the tagged source, install the locked dependencies and run the walkthrough.

```sh
corepack pnpm install --frozen-lockfile --ignore-scripts
corepack pnpm demo
```

The release downloads include the static marketplace, the bundled Verify CLI and screenshots. Check the archive hashes against `SHA256SUMS.txt`.

To propose a product, share a public summary in the [listing issue form](https://github.com/smxabc/KosselX/issues/new?template=product-listing.yml). Keep private code and evidence in your checkout. For feedback, tell us which requirement or evidence you would need before contacting a seller. [Open a feedback issue](https://github.com/smxabc/KosselX/issues/new?template=workflow-feedback.yml) · [Read the protocol](https://kosselx.pages.dev/docs/protocol/)
