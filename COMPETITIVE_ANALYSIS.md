# Competitive review
Reviewed November 27, 2026, before implementation. These are observations from public first-party pages. No accounts were created and checkout or verification systems were not tested.

| Source | Observed overlap | Design implication |
|---|---|---|
| [Vibe Mart](https://www.vibemart.app/) | Free listings for AI-built apps, agent-driven listings, claim tiers, categories and pricing | Agent-readable discovery already exists. Show exactly who supplied each piece of evidence. |
| [Vibe96](https://www.vibe96.com/) | Independent software, demos and source code, deployment and expert services | Make deployment and technical requirements directly filterable. |
| [VibeBuilds](https://www.vibebuilds.io/) | Source distribution, live demos, self-hosting instructions and a stated vetting process | Describe the concrete check, input and limitation behind each result. |
| [Product Hunt](https://www.producthunt.com/) | Product launches, community discovery, leaderboards and MCP | Serve repeated procurement searches with stable capability IDs. |
| [GitHub Marketplace](https://github.com/marketplace) | Apps and Actions for developer workflows | Include ordinary business software and local or self-hosted deployments. |
| [Acquire.com](https://acquire.com/) | Startup listings, acquisition and advisory services | Separate source acquisition from subscriptions and deployment costs. |
| [VibeMarketplace](https://www.vibemarketplace.io/how-it-works) | Seller listings, revenue-source verification and offers | Keep revenue evidence distinct from functional evidence. |

## Standards reviewed
[CodeMeta](https://codemeta.github.io/) maps software metadata across ecosystems. [Schema.org SoftwareApplication](https://schema.org/SoftwareApplication) supplies public page semantics. [SPDX](https://spdx.org/licenses/) identifies software licenses. [SemVer](https://semver.org/) provides version syntax. [JSON Schema](https://json-schema.org/) provides portable structural validation. [SLSA provenance](https://slsa.dev/spec/v1.0/provenance) describes how a build artifact was produced. This alpha does not issue SLSA attestations. [MCP tools](https://modelcontextprotocol.io/docs/learn/server-concepts) expose operations to clients. [A2A](https://a2a-protocol.org/latest/specification/) describes agent discovery and communication, including Agent Cards. Software product manifests describe a different resource.

The hypothesis to test with actual buyers is whether requirement-level evidence and explicit gaps save comparison time. The review establishes neither uniqueness nor demand.
