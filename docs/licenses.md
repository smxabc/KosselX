# Distribution licenses

The [repository license](../LICENSE) covers KosselX project code. Dependencies retain their own licenses. License identifiers in catalog manifests describe the fictional products and carry a separate scope.

Run `corepack pnpm build` to generate these notices alongside the current artifacts.

| Artifact | Notice |
| --- | --- |
| Static website | `apps/marketplace/dist/third-party-notices.txt`, served at `/third-party-notices.txt` |
| Bundled Verify CLI | `packages/verify/dist/THIRD-PARTY-NOTICES.txt`, retained with `cli.cjs` |

The [notice generator](../scripts/notices.ts) uses installed package metadata and copies the full license and notice texts found in the package directories. The browser inventory comes from the Vite client chunks. The CLI inventory comes from esbuild's output metafile and includes the esbuild notice for its emitted module helpers. The intermediate build metadata stays outside the distributed artifact directories. The generator works offline with the locked dependencies installed.

The current website JavaScript includes Zod and Vite's generated preloading helper. The CLI includes Ajv, Ajv Formats, fast-deep-equal, fast-uri and json-schema-traverse, plus esbuild's emitted module helpers. Keep the generated files with the associated build when redistributing it.

Sharp and the platform-specific libvips packages participate in the build toolchain. Sharp is Apache-2.0. The libvips distributions identify LGPL-3.0-or-later and list terms for included libraries, including applicable MPL and LGPL components. Native packages, build tools and test runners stay in their own dependency distributions. Retain their upstream licenses and notices if redistributing those packages or the installed dependency tree. Review the installed platform package's own metadata and files for that distribution.

The included MinuteSheet demonstration utility is original Apache-2.0 software. Its fictional listing describes the same license.

The marketplace self-hosts the unmodified Latin variable WOFF2 of Instrument Sans, distributed under the SIL Open Font License 1.1. The font and its full license are included in the static distribution under `/fonts/`. Other characters use the visitor's available system fonts. [Font source](https://github.com/google/fonts/tree/main/ofl/instrumentsans) · [Distributed license](../apps/marketplace/public/fonts/OFL.txt)
