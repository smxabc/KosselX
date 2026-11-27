# From a working utility to a buyer decision

A studio has JSON time logs and wants CSV project totals on its own device. MinuteSheet is the only entry in the six-product demo catalog that meets this synthetic brief. All listings are fictional. The bundled conversion program, its three functional checks, the verification report and the agent calls are real.

## Explore the redesigned marketplace

The local candidate uses a distinct line illustration for each of the six fictional products. The home index opens the selected listing. Use its arrow buttons or the arrow keys with a button focused. Motion follows the device preference. The first product link and catalog navigation also work without scripts.

[German light view](screenshots/exchange-light.png) · [German dark view](screenshots/exchange-dark.png) · [Mobile](screenshots/exchange-mobile.png) · [Catalog](screenshots/exchange-catalog.png)

## Play the demonstration

From the installed KosselX checkout with Node 24.21.0, run:

```sh
corepack pnpm demo
```

For an inspectable local folder use `corepack pnpm demo --keep`. The last JSON field gives its location. All inputs to code execution are repository-owned fixtures. The demo uses temporary local files and stdio. It never sends the brief or onboards an external seller.

| Step | What to show |
| --- | --- |
| 1. Run the product | The converter reads three synthetic time entries and outputs two rows, Archive with 15 minutes and Studio with 75. Three author-run tests exercise grouping, escaping, Unicode, empty input and rejected entries. |
| 2. Describe it | The real CLI creates a starter manifest. The script fills the publisher fields using the checked-in demo answers, then validates the resulting file. A developer fills these fields when onboarding another product. |
| 3. Verify and preview | Verify inspects the fixture without executing it. Submit produces a new local six-file packet with a fresh report, manifest, HTML preview, badge, badge evidence and review instructions. The ten static checks retain their scope. |
| 4. Admit reviewed bytes | An isolated catalog starts with five entries. The submission enters only when its exact bytes match the checked-in review record for this fictional fixture. Changed bytes fail this check. Real listings require separate review and authorization. |
| 5. Describe demand | The sample brief requires offline work, data export, a local CLI, Node.js, a software license and a zero budget. The problem statement adds context. Structured fields drive the match. |
| 6. Inspect the recommendation | MinuteSheet meets the declared requirements. A reviewed developer test supports CSV export. A separately reproduced offline test is missing. |
| 7. Ask an external agent | The sample buyer client starts a separate MCP server against the isolated catalog. It discovers the tools, searches, retrieves details and evidence, compares candidates and checks requirement matches. It asserts the same product, version, evidence digest and gaps as the buyer workflow. |
| 8. Make the decision | Compare MinuteSheet with Fieldnote. Fieldnote declares offline use but lacks the required export and local CLI. Add invoice generation as a mandatory requirement and the catalog returns zero eligible products. The buyer may download the brief privately. |

[Source utility](../../examples/demo-products/minutesheet/README.md) · [Synthetic buyer brief](../../examples/buyer-requests/minutesheet.json) · [Agent client](../../examples/agent-integrations/buyer.ts) · [Functional evidence](../../catalog/evidence/minutesheet-export.json) · [Actual static report](../../catalog/reports/minutesheet.json)

## Reproduce the browser views

Run `corepack pnpm build` and `corepack pnpm preview`. Open `http://127.0.0.1:4321/requests/`, apply the fields in the brief above and choose **Find matches**. Add **Invoice generation** to show the unmet demand. Open `/compare/?product=minutesheet&product=fieldnote` for the comparison. The German product page is at `/de/products/minutesheet/`. The generated listing preview opens directly from the retained submission folder.

![Buyer requirements and the evidence-backed match](screenshots/request-match.png)

[Local submission preview](screenshots/local-listing-preview.png) · [Product listing](screenshots/product-de.png) · [Comparison](screenshots/comparison.png) · [Unmet requirement](screenshots/unmet-request.png)

## Observed results

On macOS arm64 with Node 24.21.0, three consecutive runs took **363 ms, 283 ms and 312 ms** for the automated portion from CLI initialization through review package creation. This measurement used an installed checkout, a built CLI and prefilled fixture metadata. It excludes initial setup, human data entry, authorization, review and publication. Human onboarding time remains unmeasured. The [pilot protocol](../strategy/pilot-validation.md) defines the separate five-minute test.

The functional artifact records the commit and SHA-256 digests of the executed source and tests. The static report records a null commit because it was generated from a clean directory without Git metadata. The public report approval binds its bytes to the exact manifest. Neither artifact represents an independent audit, and the exercise records no external demand, referral or sale.
