# Listing review and takedown

The local alpha catalog contains fictional examples. Submission, buyer request
and report forms produce JSON files for the user's review. The owner selects
the responsible operator, private review channel and publication scope before
accepting real listings or reports.

## Review a proposed listing

1. Collect the product manifest, proposed public assets, and relevant evidence
   through the agreed private channel. Avoid credentials, private source,
   customer records and personal information in the review packet.
2. Match the claimed publisher to its authority to list and distribute the
   product and accompanying assets. Record what was checked and clarify
   ownership, third-party license or trademark questions before listing.
3. Validate the manifest. Check version, capabilities, pricing and terms,
   license, maintenance, hosting, data processing and limitations against the
   supplied evidence. Keep publisher claims attributed. Treat remote URLs,
   executables and repositories as untrusted during review.
4. Classify evidence and link it to capabilities and a product version. Keep
   local inspection, developer tests, and authorized independent tests
   distinguishable. Review any potentially risky external demo separately.
5. Obtain approval for the public copy and record its exact SHA-256 under the
   approved catalog scope. Build and inspect the listing, manifest, evidence
   endpoint and discovery results. Obtain release approval for the target and
   revision. [Catalog loader](../../scripts/catalog-lib.ts) · [Evidence policy](../../catalog/evidence/README.md)

Use **Manifest Valid** for protocol validity. Use **Listed** when the current
manifest bytes match a reviewed KosselX catalog entry. The local badge command
records the checked digest and the applicable review scope. An approved
fictional fixture can receive **Listed** with `fictional-demo` in its reference.
[Local badge commands](../verify/README.md#optional-local-badges)

**Self-Tested** requires a recorded passing developer functional result and
matching review records for the exact manifest and artifact bytes. Scope the
badge to the capability named in the artifact and referenced by the reviewed
manifest. A static inspection or a publisher-authored evidence field supplies
neither a test result nor an artifact review. Independent evidence requires a
reviewer outside the publisher and an authorized, scoped test with a record
of its result. [Artifact review ledger](../../catalog/evidence/reviewed.json)

## Handle a concern

1. Capture the listing ID and version, concern type, affected content, and a
   redacted explanation. Distinguish inaccurate claims, ownership or license
   concerns, unsafe links, and privacy or security exposure. Use a restricted
   channel for sensitive details.
2. Assign a reviewer and preserve the minimum relevant evidence. Compare the
   affected public copy with the approved digest and underlying claim. Record
   what was observed and what still needs confirmation.
3. For credible urgent exposure, seek operator approval to quarantine the
   listing or offending material. For routine concerns, request clarification
   through the approved channel and decide whether to correct, restrict,
   remove or retain the entry.
4. For authorized changes, update the product and review ledger together.
   Rebuild from a clean revision and verify the change across the product page,
   compare and match results, static API, downloads and MCP data. Confirm cache
   invalidation with the host when a public version exists.
5. Record the decision and reasons, affected revisions, release approval,
   verification checks and any appeal or follow-up path. Keep private evidence
   out of the public record.

Ownership, licensing, privacy and consumer-facing terms need operator review
before real listings. Set a private channel for notices and appeals, an owner
for urgent triage, retention limits and a documented publication decision.
The local workflow does not establish a legal duty, identity or delivery
deadline.
