# Implementation decisions

| Decision | Reason and consequence |
|---|---|
| KosselX | Founder selected the name on 27 November 2026 after the initial preferred namespace was found occupied. Software, URLs, package names, CLI and docs use KosselX. The original checkout is preserved separately. Registry lookups are point-in-time checks, and legal clearance is a separate launch decision. |
| Node 24.21.0 and pnpm 10.34.9 | Pinned, locally tested host and package manager. Corepack selects the version even with a different global pnpm. A frozen lockfile, ignored installation scripts and exact direct dependency pins keep installation consistent. |
| Astro 7.4.13, strict TypeScript 6.0.3 | Static pages provide complete initial HTML. The Astro type checker supports TypeScript 6. Small event handlers and project CSS implement the interactive parts without a client rendering framework. |
| JSON Schema Draft 7, Ajv 8.20.0 | Broad portable schema support and explicit application checks for reference resolution and URL policy. Locked resolutions supersede an earlier affected Ajv 8.17.1. |
| Git manifest and evidence review | Exact SHA-256 digests detect edits since review. A digest requires a trusted maintainer to establish authority and provenance. |
| Source workspace SDK, MCP 1.32.2, Zod 4.6.7 | External integrations can run immediately from checkout. Only the local stdio SDK client was tested. Registry publication is separate. |
| Vitest 5.1.2, Playwright 1.65.1 and axe-core integration | Fixture, CLI, transport, browser and automated accessibility checks complement a manual screenshot review. |
| Static Pages candidate | A prebuilt directory can be reviewed before a manual upload. All features work locally, and no accounts are needed for development. |

The lockfile is the authoritative dependency graph. [Cost assumptions](COSTS.md) · [License scope](LICENSE) · [Release checklist](RELEASE_CHECKLIST.md)

## Strategic extension

Commercial rights are an optional namespaced extension of protocol 0.1.0. A purchase price, billing cadence and an offer of project ownership convey different information. For buyer matching, the catalog passes version- and capability-bound functional receipts explicitly. Reuse the reference validator in an independent catalog and apply a separate human publication policy. Private buyer briefs, shareable static cards and the local MCP client work without new infrastructure. [Portable catalog](docs/protocol/INDEPENDENT_CATALOG.md) · [Architecture](ARCHITECTURE.md)

## Localized static pages and appearance

English source pages generate German, Spanish, French and Simplified Chinese editions. Version-pinned parse5 8.0.0 parses the generated markup so translated text can retain link and code boundaries. Browser controls use local dictionaries. Locale prefixes apply to human pages. JSON schemas, API paths, protocol values and exports remain portable across languages. Language selection travels in the URL, while the device remembers its explicit theme preference. This design requires neither an inference service nor a translation account.
