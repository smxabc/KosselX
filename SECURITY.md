# Security policy

The current review scope is the local KosselX alpha. It includes the marketplace
build and preview, public catalog data, manifests and reports, Verify and local badges, the SDK,
matching engine, and read-only MCP server.

## Reporting a security issue

Use [GitHub private vulnerability reporting](https://github.com/smxabc/KosselX/security/advisories/new). Include the affected
revision and component, the security boundary involved, the observed result
and impact, and a minimal synthetic example where helpful. Redact credentials,
personal data and local paths. The alpha listing report creates a local file
for catalog concerns. It has no security intake endpoint.

Test against a local checkout and synthetic data. Report unintended execution,
private-file access or overwrite, disclosure of draft data, unsafe rendering of
untrusted data, catalog approval bypass, and misrepresented evidence.

## Triage

1. Record the affected revision, install or deployment context, and potential exposure.
2. Limit access to the report and preserve a redacted copy of the relevant evidence.
3. Verify the affected boundary with a safe local check and assign an owner.
4. Fix and retest the normal and failure paths. Coordinate any release, takedown
   or external notification with the operator.

Treat issues that expose private data or allow execution with the verifier,
build, or reader's authority as urgent. Prioritize evidence and listing
integrity issues by the capabilities, people and decisions affected.

[Threat model](docs/security/THREAT_MODEL.md) · [Catalog review and takedown](docs/security/TRUST.md)

## Submission and agent review

The local submission command writes an allowlisted review packet to a new directory. It rechecks the project and generates its own report. Inspect the packet before deliberately sharing it. The public API exports only fixed, approved catalog resources and a reviewed example report. External clients can verify the bytes against the manifest and report digests. A seller contact is an external destination authorized for an exact reviewed entry. The alpha offers no purchase or payment tool.
