# Migrate to Protocol 0.1.0

Version 0.1.0 is the first formal KosselX protocol version. There is no earlier supported wire format.

1. Generate or copy a complete 0.1.0 manifest. Assign a stable lowercase, hyphenated product ID and set `protocolVersion` to `0.1.0`. Set `version` to the actual product release.
2. Map old product copy to the corresponding disclosure fields. Record unavailable optional resources with the empty or null values defined by the schema. State material unknowns in the relevant disclosure.
3. Move supporting artifacts into the evidence list. Use IDs to associate them with capabilities. Keep existing evidence provenance and downgrade unrecorded functional claims to publisher declarations.
4. Record the license and price separately. Review listed personal data, hosting prerequisites, maintenance, limitations and the ownership declaration.
5. Run validation and generate a fresh verification report against the migrated manifest and checkout. Keep any older reports with their original metadata.

Consumers should check `protocolVersion` before interpreting a payload and return an unsupported-version error for unknown versions. Future releases will provide schema and migration notes with their changes.

## Adopt the optional commerce extension

Keep `protocolVersion` at `0.1.0`. Add `vendorExtensions["org.kosselx.commerce"]` with `version: 1`, `rightsType` and `rightsStatus` if the publisher can distinguish the proposed arrangement from the billing model. Set unknown fields explicitly when terms are unavailable. An optional `sellerContactUrl` requires a real product and publication permission. Update the catalog review when any reviewed manifest bytes change. See the [field definitions](README.md#pricing-and-licensing).
