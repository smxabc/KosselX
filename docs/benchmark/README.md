# Synthetic matching benchmark

Run from the repository root with the pinned toolchain.

```sh
corepack pnpm install --frozen-lockfile
corepack pnpm benchmark
```

The [recorded run](results.md) includes the runtime, input digest, aggregate scores and top result for each request. The script uses five reviewed fictional catalog manifests and two Bayline variants created in memory. Each variant references a synthetic record scoped to one capability. Those two records exercise ranking and evidence-gap handling without test execution. The source catalog separately includes a developer-run test of Ledgerleaf's isolated CSV fixture. Its invoice-generation claim still has an evidence gap.

## Three methods

| Method | Input and output |
| --- | --- |
| Keyword | Calls the SDK's `searchProducts` with literal tokens. Catalog ID order supplies the ranking. The interface returns candidate products. |
| Structured only | Calls `matchRequirements` on the same products after removing all evidence and references. The comparison uses eligible rows and their required gaps and omits evidence diagnostics. |
| Evidence-aware | Calls `matchRequirements` on the full fixture. The comparison uses eligible rows, required gaps and the gaps in evidence for relevant supported capabilities. |

The [fixed requests and reference labels](../../examples/benchmark/cases.json) cover booking, roles, deployment, licensing, billing, optional features and unsupported or planned capabilities. They give each method the same fictional product set. The structured methods receive manually defined requirements. The keyword method receives manually chosen literal queries. The [two evidence variants](../../examples/benchmark/variants.json) differ in which capability receives an evidence reference. The preferred result has the required capability and corresponding synthetic evidence in those two tie cases.

## Measures

| Measure | Counting rule |
| --- | --- |
| Fit-case coverage | Requests with at least one labeled eligible product where the method returned a labeled eligible product. |
| Eligible candidate recall | Returned eligible product IDs across all requests divided by the number of labeled eligible product IDs. |
| Exact top-1 | Requests where the first candidate equals the preferred ID. An empty result is correct when no product meets the requirements. |
| Required and evidence gaps | Recall and precision counted against fixed gap labels on named product–request pairs. The adapter reads capability IDs and normalizes the matcher's explanation strings for budget, support and functional evidence. |
| Median ms/query | Median of 200 full request-set runs per method after 20 warm-up rounds. The in-memory timing includes requirement parsing and result construction and excludes file reads and browser or network work. |

## Interpretation

This run demonstrates behavior on a small set of designed cases. Structured requirements improve coverage by supplying constraints and capability IDs directly. Evidence changes two rankings where the structured inputs otherwise tie. The workshop case with required export exposes a capability gap because the manifest marks export as planned. The local script uses one workstation and timing can vary between runs.

The fixture size, hand-selected labels and input differences limit conclusions to the tested cases. The results leave free-text requirement extraction, real buyer outcomes, real product verification, larger catalogs and end-to-end latency for separate evaluation. For an exact rerun, check out the same repository revision and compare the input SHA-256.
