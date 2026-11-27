# KosselX Verify

KosselX Verify creates a local, unsigned self-inspection report. It records manifest
metadata and statically observable evidence for ten dimensions.

From the KosselX workspace, build the bundled CLI after installing the workspace
dependencies.

```sh
corepack pnpm --filter @kosselx/verify build
corepack pnpm exec kosselx init ./my-project
corepack pnpm exec kosselx validate ./my-project
corepack pnpm exec kosselx verify ./my-project
corepack pnpm exec kosselx report ./my-project
```

Use an existing project directory. Omitting it selects the current directory.
`init` creates `kosselx.json` with fictional example values. `validate` checks the
manifest against the KosselX protocol. `verify` creates `kosselx-report.json` by
default. `report` prints a summary of recognized local checks and limitations.

To repeat an inspection, send the JSON to stdout or select a new filename.
File arguments are direct children of the project directory.

```sh
corepack pnpm exec kosselx verify ./my-project --out -
corepack pnpm exec kosselx verify ./my-project --out review-02.json
corepack pnpm exec kosselx report ./my-project --input review-02.json
```

A failed static check returns exit code 1 and still produces the report.
Read, write, and validation failures return 1. Invalid arguments return 2.

## Interpreting the report

The ten dimensions cover functional evidence, documentation, installability,
maintainability, dependency transparency, licensing transparency, security-related
evidence, deployment requirements, accessibility evidence, and support and
maintenance.

`PASS` means the stated evidence was observed within the documented scope.
`WARN` marks partial static evidence. `FAIL` records a static check that found a
known credential pattern. `NOT_TESTED` identifies a dimension with unavailable
evidence or a check outside local inspection. The protocol also accepts
`NOT_APPLICABLE` for checks where applicability can be established.

The scanner inspects file presence and bounded UTF-8 text. It checks the README
for capability identifiers and installation guidance and looks for recognized
dependency files, lockfiles, license text, source and test structure, deployment
files, and accessibility and maintenance documentation. It reports credential
pattern categories without including matching text or file paths. File output is
exclusive and refuses existing files. Directory and text reads skip symbolic
links, hard-linked files, special files, generated directories, and dependency
trees. The scan visits up to 2,000 entries, five directory levels below the
project root, and 300 text candidates. Its text limits are 96 KiB per candidate
and 4 MiB in total.

The report displays the local Git HEAD identifier when available from bounded
reads within the project. It describes the inspected working tree, which can
include uncommitted content. Linked worktree metadata outside the directory
does not supply a commit identifier.

Verification runs locally and offline. Installation, application execution,
functional testing, accessibility evaluation, license interpretation, and
deployment are outside its scope. A passing credential check covers the
recognized patterns and inspected text only. This self-inspection carries no
independent verification or catalog approval.

[Reproduce the walkthrough](../../examples/verification/README.md)

## Optional local badges

Run badge generation from the KosselX workspace with a new output directory
inside an existing parent.

```sh
corepack pnpm badges manifest-valid ./my-project ./manifest-badge
corepack pnpm badges listed bayline ./bayline-badge
corepack pnpm badges self-tested ledgerleaf ./ledgerleaf-csv-badge --capability data-export
```

| Badge | Evidence required |
| --- | --- |
| **Manifest Valid** | The selected project's `kosselx.json` passes protocol validation. |
| **Listed** | The product ID resolves in the local reviewed catalog and its current manifest digest matches the review ledger. |
| **Self-Tested** | An approved, passing developer functional artifact is linked to the explicitly named supported capability in the current reviewed manifest. The badge identifies the capability and labels fictional evidence as a fixture. |

The command creates a static SVG, an evidence reference JSON, and a
`README.md` with relative links to both files. Keep them together to preserve
the badge's context. The JSON records the product version and SHA-256 of the
manifest bytes checked at generation. For Self-Tested it also records the
approved artifact path and digest. The generator refuses a missing or
inconsistent review, a stale digest, or an artifact without a passing
developer result for the named capability. It reads recorded results offline.
The Ledgerleaf example covers two checks of its fictional CSV export fixture.
[Reviewed Ledgerleaf artifact](../../catalog/evidence/ledgerleaf-csv.json)

Treat badge assets as local snapshots and regenerate after changing the
manifest. [Catalog review and takedown](../security/TRUST.md)
