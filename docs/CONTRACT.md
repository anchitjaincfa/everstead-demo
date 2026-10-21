# Everstead domain contract

Everstead is a Certificate & Clearance Desk: a coordination layer for intake, evidence, review, blockers, and release readiness. It does **not** replace EDRS, a case-management system, or another system of record. Integrations supply references and revision metadata; authoritative records remain in their source systems.

## Determinism and safety

- The demo clock is fixed at `2026-11-02T14:00:00Z` (09:00 Eastern Standard Time).
- All seed data is fictional and uses synthetic identifiers. It must never be mixed with production data.
- Domain functions are pure. The caller owns persistence, authentication, authorization, encryption, and transport.
- User-facing wording describes workflow state. It does not promise legal sufficiency, authenticity, compliance, approval, eligibility, or outcomes.
- Commands use optimistic concurrency through `expectedVersion`. A rejected command leaves the prior state untouched.

## Aggregate

`CaseFile` is the aggregate root. It contains subject display metadata, request type, jurisdiction, priority, due date, owner, seven tracks, blockers, an optional release binding, and append-only audit events. Dates are ISO-8601 UTC strings. Records are immutable values; commands return a new aggregate.

The seven tracks are ordered and stable:

1. `intake`
2. `identity`
3. `authority`
4. `record`
5. `fees`
6. `clearances`
7. `release`

Tracks move among `not_started`, `collecting`, `needs_action`, `ready_for_review`, `in_review`, `approved`, and `waived`. `approved` and `waived` satisfy release readiness. A track can return to any earlier state when evidence changes; an issued release is then invalidated if its bound snapshot changed.

## Board precedence

Each active case appears in exactly one lane. The first matching rule wins:

1. **Blocked** — an open blocker exists or a release has been invalidated.
2. **Released** — an issued release exists and its fingerprint still matches the current case.
3. **Ready to release** — all seven tracks are approved or waived and there are no open blockers.
4. **Needs attention** — the due date is before the supplied clock or a track has `needs_action`.
5. **In review** — a track is `ready_for_review` or `in_review`.
6. **Needs attention** — safe fallback for incomplete work.

Archived cases do not appear. Within each lane, expedited work sorts first, followed by due date and reference.

## Release binding and invalidation

A release can be bound only when the case is release-ready. Binding records a deterministic fingerprint of release-relevant data: subject, request, jurisdiction, track decisions, evidence identifiers/revisions/sources, and unresolved blocker identifiers/codes. The fingerprint is a change detector, not a cryptographic signature.

Issuance requires the same current fingerprint and an eligible case. After issuance, any command that changes release-relevant data marks the release `invalidated`, records the timestamp and reason, and appends an explicit audit event. Assignment, binding, issuance, and archival do not invalidate a release. An invalidated release is never silently restored; a release manager must resolve the case, bind a new release, and issue it.

## Personas

| Persona | Intended scope |
| --- | --- |
| Intake coordinator | Route cases, edit intake work, and manage blockers |
| Review specialist | Review evidence and record track decisions |
| Release manager | Bind and issue release snapshots |
| Supervisor | Manage exceptions and all operational actions |
| Auditor | Read cases, lineage, and audit history |
| Requester | Read only the request associated with their synthetic external reference |

`personaCan` is a UI/domain affordance, not an authorization boundary. A real service must enforce authorization server-side.

## Commands and errors

Supported commands are `assign_case`, `set_track_status`, `upsert_evidence`, `add_blocker`, `resolve_blocker`, `bind_release`, `issue_release`, and `archive_case`. Expected failures are values with one of these codes: `VERSION_CONFLICT`, `NOT_FOUND`, `INVALID_TRANSITION`, `NOT_RELEASE_READY`, or `ALREADY_ARCHIVED`.

## Integration boundary

Evidence references carry a source (`edrs`, `case_system`, `upload`, or `attestation`), stable external identifier, revision, and received time. They intentionally do not store source documents or sensitive personal data. A future adapter should map provider payloads into this narrow shape, preserve provenance, and trigger a new revision when authoritative content changes.
