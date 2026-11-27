# KosselX 0.1.0-alpha

KosselX is an alpha catalog for discovering and comparing independent software by capabilities, operating requirements and evidence. This release shows the workflow with five fictional products.

## Try the alpha

1. Open Find a match and require Appointment booking and Data export.
2. Inspect Bayline's match. Its manifest declares appointment booking and marks export as planned, so the required export appears as a gap.
3. Read the product's evidence and limitations, or download the results as JSON. [Interactive demo]({{DEMO_URL}}/match/)

## What's included

- The KosselX Protocol 0.1.0 product manifest and verification report formats, with validators and examples.
- A browser catalog, product comparisons and deterministic matching against required and preferred capabilities, a stated budget and deployment requirements.
- An SDK, machine-readable catalog endpoints and a read-only MCP server for agent integrations.
- A local verification CLI that records metadata and static observations from your own checkout.
- A reproducible synthetic benchmark with its labeled inputs, comparisons and limitations.

From the repository checkout, run the demo and benchmark with the pinned toolchain.

```sh
corepack pnpm install --frozen-lockfile
corepack pnpm dev
corepack pnpm benchmark
```

The listings and prices are fictional. Local verification reports are unsigned self-inspections. Catalog inclusion, functional testing and independent review have separate scopes. [Repository]({{REPO_URL}}), [Feedback]({{FEEDBACK_URL}})
