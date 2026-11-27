# KosselX Protocol 0.1.0

KosselX publishes structured product disclosures for people and software. A publisher writes `kosselx.json` to describe one version of a product. The local verifier produces `kosselx-report.json` with the checks it performed and their limits.

- [Product manifest schema](../../packages/protocol/schemas/kosselx.schema.json)
- [Verification report schema](../../packages/protocol/schemas/kosselx-report.schema.json)
- [Release history](CHANGELOG.md)
- [Migration guide](MIGRATION.md)

Both formats use JSON Schema Draft 7 and require `protocolVersion: "0.1.0"`. Unknown properties fail validation. The [reference validators](../../packages/protocol/src/index.ts) also enforce rules involving multiple fields or more than one record.

## Product manifest

| Fields | How to fill them |
| --- | --- |
| `id`, `name`, `version`, `description`, `updatedAt` | Keep the ID stable across releases. Use Semantic Versioning for the release and a timezone-qualified date-time for the last manifest update. |
| `publisher`, `ownership`, `fictional` | Identify the submitter and record who declares ownership or submission authority. The declaration is self-reported. Set `fictional` to true for illustrative listings. |
| `category`, `tags`, `targetAudience` | Describe the workflow and intended users. The KosselX catalog checks category and capability IDs against its published vocabularies. |
| `capabilities`, `evidence` | Assign each capability a structured status and list any evidence IDs relevant to that claim. |
| `pricing`, `licensing` | Describe purchase or access and identify the stated license or commercial terms separately. |
| `installation`, `deployment`, `technologies` | Identify prerequisites, deployment modes, hosting and the main technology choices. |
| `maintenance`, `support`, `limitations` | Disclose maintenance expectations, support channels and known limits. |
| `dataProcessing` | Describe personal data handling and list requirements the operator must address. Use `unknown` for unconfirmed handling. |
| `extensions`, `interfaces` | Describe the available extension points and the interfaces an operator or integrator can use. |
| `repository` | Provide the repository URL and full immutable Git commit for this release. Use null if the repository details are unavailable. |
| `screenshots`, `demo`, `links` | Supply screenshot URLs with text alternatives, an explicitly authorized demo URL, and optional website and documentation links. Use an empty screenshot array or a null demo when absent. |

### Capabilities and evidence

`supported` is a publisher claim for the product version. `planned` describes intended work, and `unsupported` discloses a missing capability. A claim with an empty evidence list carries the declared status without corroborating artifacts.

| Evidence kind | Scope |
| --- | --- |
| `metadata` | A manifest declaration or a check of its structure and relationships. |
| `static` | An observation from reading an artifact without running application code. |
| `developer-functional` | A recorded functional test by the product developer, with an artifact or link. |
| `independent-functional` | A recorded functional test by a party independent of the product developer, with an artifact or link. The identity, scope and provenance require review. |

Use unique capability and evidence IDs within each manifest. Capability evidence IDs must resolve to the same manifest. An `artifact` path is relative to the project root and uses forward slashes. Every reference remains subject to review and filesystem containment checks when opened.

### Pricing and licensing

Pricing models are `free`, `open-source`, `one-time`, `monthly`, `annual`, `source-acquisition` and `contact`. For a published price, supply amount and three-letter currency together. Amounts are non-negative values in major currency units. Free, open-source and contact models omit both fields.

The schema lists accepted license IDs. Standard IDs identify the stated license. `LicenseRef-Proprietary`, `LicenseRef-Commercial`, `LicenseRef-Source-Acquisition` and `LicenseRef-Unspecified` identify disclosures in this protocol. A terms URL can provide the applicable agreement or license text. Source acquisition describes an intended commercial arrangement. Any ownership transfer or grant of rights depends on its actual agreement.

### External resources

Use HTTPS URLs with a qualified domain and no embedded credentials. The reference validator rejects IP literals and common local-only domains. This validation checks URL syntax and host form. It does not contact the host or establish who controls it. Demo authorization records the publisher's declaration. Catalog inclusion and access to external content require their own review.

### Vendor metadata

Use `vendorExtensions` for optional vendor-specific fields. Group fields under a namespace such as `com.example.workspace`. Each group holds a bounded set of scalars or short arrays of scalars. The catalog treats these values as opaque metadata. The separate `extensions` array describes ways to extend the product software.

## Verification report

The report records the protocol and verifier versions, product ID and version, UTC or offset-qualified timestamp, platform, Node version and full checked-out commit when known. Its origin is `local-self-inspection`. Its limitations document the report's scope and provenance. Each check has a unique ID, short result summary, status, kind and any relevant evidence references. A report by itself cannot resolve evidence in a separately supplied manifest.

| Status | Meaning |
| --- | --- |
| `PASS` | The stated check ran and satisfied its stated conditions. |
| `FAIL` | The stated check ran and found a failure. |
| `WARN` | The check identified a condition that merits attention. |
| `NOT_TESTED` | The check was unavailable, skipped or outside the verifier's execution scope. |
| `NOT_APPLICABLE` | The check did not apply to the inspected product or artifact. |

Apply each status only to its individual check. A schema pass covers metadata conformance. A static pass covers the declared inspection. Functional results need an actual execution artifact. The local verifier does not execute submitted projects or confer a catalog approval, ownership review or independent certification.

## Examples

| Expected result | Product | Report |
| --- | --- | --- |
| Valid | [Sample exporter](examples/valid-product.json) | [Illustrative local inspection](examples/valid-report.json) |
| Invalid | [Wrong version and unauthorized HTTP demo](examples/invalid-product.json) | [Unsupported origin and status](examples/invalid-report.json) |

The [Bayline walkthrough](../../examples/demo-products/bayline/README.md) shows how to interpret a fictional catalog entry and its missing functional evidence.
