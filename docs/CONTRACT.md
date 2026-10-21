# Everstead domain contract

Everstead is a Certificate & Clearance Desk: a coordination layer for intake, evidence, review, blockers, and release readiness. It does **not** replace EDRS, a case-management system, or another system of record. Integrations supply references and revision metadata; authoritative records remain in their source systems.

## Determinism and safety

- The demo clock is fixed at `2026-11-02T14:00:00Z` (09:00 Eastern Standard Time).
- All seed data is fictional and uses synthetic identifiers. It must never be mixed with production data.
- Domain functions are pure. The caller owns persistence, authentication, authorization, encryption, and transport.
- User-facing wording describes workflow state. It does not promise legal sufficiency, authenticity, compliance, approval, eligibility, or outcomes.
- Commands carry `caseId`, actor identity, actor persona, and `expectedVersion`. The runtime rejects wrong-case, unauthorized, and stale commands without changing state.

## Aggregate

`CaseFile` is the aggregate root. It models the decedent separately from the informant/requester, then records request type, jurisdiction, priority, due date, owner, seven tracks, blockers, append-only release attempts, and append-only audit events. Dates are ISO-8601 strings compared as instants with `Date.parse`; offset-equivalent timestamps are equal. Records are immutable values; commands return a new aggregate.

The seven tracks are ordered and stable:

1. `intake`
2. `identity`
3. `authority`
4. `record`
5. `fees`
6. `clearances`
7. `release`

Tracks move among `not_started`, `collecting`, `needs_action`, `ready_for_review`, `in_review`, `approved`, and `waived` through the explicit `TRACK_TRANSITIONS` graph. Review and approval states require at least one evidence reference; waiver requires an explanatory note. `approved` and `waived` satisfy release readiness. Adding or revising evidence automatically returns a reviewed or approved track to `collecting`, clears its review timestamp, and requires renewed review.

## Board precedence

Each active case appears in exactly one lane. The first matching rule wins:

1. **Blocked** — an open blocker exists.
2. **Released** — an issued release exists and its fingerprint still matches the current case.
3. **Ready to release** — all seven tracks are approved or waived and there are no open blockers. An invalidated historical attempt does not keep a renewed, ready case blocked; `selectLaneReason` directs the operator to bind a new attempt.
4. **Blocked** — a bound or issued snapshot changed and renewed review is incomplete.
5. **Needs attention** — the due date is before the supplied clock or a track has `needs_action`.
6. **In review** — a track is `ready_for_review` or `in_review`.
7. **Needs attention** — safe fallback for incomplete work.

Archived cases do not appear. Within each lane, expedited work sorts first, followed by due date and reference.

## Release binding and invalidation

A release can be bound only when the case is release-ready and no bound or issued attempt is active. Binding stores both a structured `ReleaseSnapshot` and its deterministic fingerprint. The snapshot contains release-relevant decedent, request, jurisdiction, track decisions, evidence identifiers/external references/revisions/sources/epistemic classes, and unresolved blocker identifiers/codes so the UI can explain later differences. The fingerprint is a change detector, not a cryptographic signature.

Issuance requires the same current fingerprint and an eligible case. Any release-relevant change after binding or issuance marks that attempt `invalidated`, records the timestamp and reason, and appends a uniquely identified audit event. Assignment, binding, issuance, and archival do not invalidate a release. Attempts are never overwritten: after invalidation, a release manager binds a new, uniquely identified attempt while history remains available. Binding over a bound or issued attempt is rejected.

## Personas

| Persona | Intended scope |
| --- | --- |
| Intake coordinator | Route cases, edit intake work, and manage blockers |
| Review specialist | Review evidence and record track decisions |
| Release manager | Bind and issue release snapshots |
| Supervisor | Manage exceptions and all operational actions |
| Auditor | Read cases, lineage, and audit history |
| Requester | Read only the request associated with their synthetic external reference |

`COMMAND_CAPABILITIES` maps every command to a required capability, while approval/waiver specifically requires `track:review`. `executeCommand` enforces this model for the demo. A real service must repeat authorization server-side and must not trust client-supplied persona values.

## Commands and errors

Supported commands are `assign_case`, `set_track_status`, `upsert_evidence`, `add_blocker`, `resolve_blocker`, `bind_release`, `issue_release`, and `archive_case`. Expected failures are values with one of these codes: `VERSION_CONFLICT`, `NOT_FOUND`, `FORBIDDEN`, `INVALID_TIMESTAMP`, `INVALID_TRANSITION`, `EVIDENCE_REQUIRED`, `EVIDENCE_REVISION_CONFLICT`, `DUPLICATE_BLOCKER`, `NOT_RELEASE_READY`, `RELEASE_ALREADY_ACTIVE`, `RELEASE_ID_REUSED`, or `ALREADY_ARCHIVED`. Command, evidence-received, and blocker-created timestamps are rejected unless JavaScript can parse them as instants.

## Integration boundary

Evidence references carry a source (`edrs`, `case_system`, `upload`, or `attestation`), stable external reference, strictly increasing revision, received time, and epistemic class (`authoritative_source`, `submitted_copy`, `attestation`, or `derived`). These fields describe provenance, not truth: an `edrs` source label means only that the demo recorded an EDRS reference. Everstead does not independently verify that source. References intentionally omit source documents and sensitive personal data. A future adapter should map provider payloads into this narrow shape, preserve provenance, and trigger a new revision when authoritative content changes.
