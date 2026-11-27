# KosselX synthetic matching benchmark

Runtime Node v24.21.0 on darwin arm64. 7 synthetic manifests, 11 labeled requests and 14 audited product–request pairs.

Input SHA-256 `f3bfa486e3f46f360b8e929295b50d72219b44c40a86a8fdfb48b504143f56d7`.

| Method | Fit-case coverage | Eligible candidate recall | Exact top-1 | Required gap recall | Required gap precision | Evidence gap recall | Evidence gap precision | Median ms/query |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Keyword | 6/8 | 12/16 | 4/11 | 0/5 | — | 0/13 | — | 0.004 |
| Structured only | 8/8 | 16/16 | 9/11 | 5/5 | 5/5 | 0/13 | — | 0.012 |
| Evidence-aware | 8/8 | 16/16 | 11/11 | 5/5 | 5/5 | 13/13 | 13/13 | 0.012 |

| Request | Expected top result | Keyword | Structured only | Evidence-aware |
| --- | --- | --- | --- | --- |
| workshop-booking | bayline-booking-fixture | bayline | bayline | bayline-booking-fixture |
| workshop-access | bayline-role-fixture | bayline | bayline | bayline-role-fixture |
| workshop-synonym | bayline | — | bayline | bayline |
| annual-budget-boundary | bayline | bayline | bayline | bayline |
| planned-export | — | bayline | — | — |
| offline-checklist | fieldnote | fieldnote | fieldnote | fieldnote |
| local-invoicing | ledgerleaf | ledgerleaf | ledgerleaf | ledgerleaf |
| source-acquisition | signal-shelf | — | signal-shelf | signal-shelf |
| support-budget-mismatch | — | handoff-desk | — | — |
| missing-employee-scheduling | — | bayline | — | — |
| support-handoff | handoff-desk | handoff-desk | handoff-desk | handoff-desk |

Timing is the median wall-clock duration per query over 200 full request-set rounds after 20 warm-up rounds. It excludes loading the catalog and fixtures. A dash denotes abstention or undefined precision.

See [benchmark method and limitations](README.md).
