# Local verification walkthrough

Tiny Notes Export is a fictional fixture whose source and tests are included.
Build the verifier from the repository root after installing workspace
dependencies, then run the walkthrough.

```sh
corepack pnpm --filter @kosselx/verify build
node examples/verification/reproduce.mjs
```

The script copies the fixture and repository license to a fresh temporary
directory, runs `init`, fills the starter manifest with the example disclosures,
runs `validate` and `verify`, then renders the result with `report`. The JSON
report goes to stdout. The command transcript goes to stderr. It removes the
temporary copy after the run.

The included snapshot was created by running this script. It records an actual
static inspection of the fictional fixture. The timestamp and runtime
environment can change across runs. Functional evidence stays `NOT_TESTED`
because Verify only reads the fixture. [Recorded report](./kosselx-report.snapshot.json)

The separately authored fixture tests run with Node's built-in runner.

```sh
node --test examples/verification/demo/export.test.mjs
```

## Generated badge examples

Each example includes the generated SVG, Markdown embed and evidence reference.

- The Tiny Notes Export manifest passed protocol validation. [Manifest Valid](./badge-examples/manifest-valid/README.md)
- Bayline matches its reviewed fictional catalog entry. [Listed](./badge-examples/listed/README.md)
- The Ledgerleaf developer checks cover the fictional CSV export fixture. [Self-Tested](./badge-examples/self-tested/README.md)
