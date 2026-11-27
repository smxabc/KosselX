# Ledgerleaf CSV demonstration
Ledgerleaf is a fictional product. Its small original CSV fixture is included under the repository Apache-2.0 license. The MIT license field in the fictional product manifest illustrates a seller term and applies to no real commercial offer.

1. Run `node --experimental-strip-types examples/demo-products/ledgerleaf/check.ts` from the root. The script executes only this repository's small, authored module. It checks the header and a quoted invoice row.
2. Compare its source and check hashes with the [recorded result](../../../catalog/evidence/ledgerleaf-csv.json). The execution timestamp and local Node version can differ.
3. Inspect [the reviewed listing](../../../catalog/products/ledgerleaf.json). Only `data-export` cites this result.
4. In the local marketplace choose **Find a match**, require **Data export** and **Invoice generation**, and choose **MIT**. Ledgerleaf shows both declarations and a functional-evidence gap for invoice generation. Download the requirements and compare it with a second product.

KosselX Verify never runs this example when inspecting a third-party checkout. Publication of a real listing requires separate authorization.
