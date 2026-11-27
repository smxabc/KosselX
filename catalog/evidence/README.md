# Catalog evidence

Public evidence records live in each reviewed product manifest's `evidence`
array. Capabilities reference their evidence by ID through `evidenceRefs`.
The build exposes the records through the product page, product manifest and
versioned evidence endpoint. Add only reviewed material intended for all
those surfaces.

| Kind | What the record can support |
| --- | --- |
| `metadata` | A declaration or observable document field, attributed to its source. |
| `static` | A specific file or documented property observed without executing the product. |
| `developer-functional` | A named test or workflow run by the developer, scoped to the reported environment and product version. |
| `independent-functional` | An authorized test run by a reviewer independent of the publisher, with version, scope, method and result recorded. |

For functional claims, retain a redacted artifact or a reviewed HTTPS reference
and record who collected it, when, the version or commit, environment, inputs,
observed result and known limits. Add separate evidence for separate
capabilities if one run covers only part of the claim.

Keep raw logs, credentials, personal data, private source and unreleased
materials in the reviewer's restricted records. Include a public summary and
reference only after confirming permission and reviewing the public copy.
External references remain untrusted data. CLI output has local self-inspection
provenance and requires human review before catalog use.

[Evidence protocol](../../docs/protocol/README.md) · [Real static report from the fictional example](../../examples/verification/README.md) · [Catalog review and takedown](../../docs/security/TRUST.md)
