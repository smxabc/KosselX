# Show HN: KosselX, a software catalog that explains requirement gaps

Submission link — `{{DEMO_URL}}/match/`

I built KosselX after reviewing how much product comparison depends on searching descriptions and checking each claim manually. The experiment starts with a product manifest that names capabilities, price, license, hosting and the evidence available for individual claims.

The demo has five fictional products. In Find a match, require Appointment booking and Data export. Bayline, the workshop booking example, declares the first and lists the second as planned. The result shows the missing requirement and the available evidence. You can compare products and download the result as JSON.

The matching engine uses the selected fields deterministically. The repository includes the schemas, local self-inspection CLI, TypeScript SDK, read-only MCP tools and a synthetic benchmark. [Source]({{REPO_URL}}), [Benchmark]({{REPO_URL}}/blob/main/docs/benchmark/README.md)

I'd like to hear about one criterion you had to check manually the last time you selected software. If you try the demo, which field or evidence would you need before trusting a match?
