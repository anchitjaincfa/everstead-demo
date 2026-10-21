# Everstead architecture reference

> **Not built — design intent.** This document describes a proposed production architecture. The repository currently implements a static synthetic demonstration, deterministic fixtures, a pure domain core, and contract tests. It has no production identity, persistence, authoritative-system integration, sensitive document storage, notification delivery, or official issuance capability.

## System boundary

Everstead is intended to coordinate certificate and clearance work around authoritative systems. It should not become the source of truth for civil registration or replace the organization’s case system. Provider adapters translate authoritative references into narrow internal facts with recorded source, revision, retrieval time, and freshness. A label that says a fact was recorded from EDRS does not mean Everstead independently verified it.

The product separates four concepts that are easy to blur:

1. A source observation records what a provider returned at a particular revision and time.
2. A human decision records an authorized reviewer’s disposition and rationale for a workflow track.
3. A readiness result derives from current case inputs and approved policy; it is not stored as an independent truth.
4. A release attempt binds a decision to exact input revisions. Later relevant changes invalidate that binding while preserving its history.

## Proposed modules

### Experience layer

Role-aware desk and case views submit case-scoped commands and render selector output. Requester links expose only the requested write operation and never return case data or prior values. Final-check and print views display the source revisions and rule-pack version behind a decision.

### Domain core

Framework-free types, commands, and selectors own workflow invariants: track decisions, blockers, board precedence, freshness, readiness, binding, invalidation, archive behavior, and audit explanations. Derived state is calculated in one place and is not independently persisted.

### Application services

Services authorize commands, load the expected case revision, invoke domain behavior, atomically store events and current state, and enqueue side effects through an outbox. Commands use idempotency keys. Revision conflicts return a field-level comparison rather than silently overwriting work.

### Repository and audit

The transactional store contains organization-scoped cases, source observations, decisions, bindings, and append-only audit events. Sensitive documents belong in encrypted object storage behind short-lived access grants. Search and analytics receive minimized projections and can be rebuilt from durable sources.

### Provider adapters

Adapters isolate identity, authoritative sources, document scanning and storage, notification delivery, exports, and signing. Provider payloads never leak into the domain model. Each adapter has explicit timeout, retry, circuit-breaker, observability, and reconciliation behavior.

## Trust boundaries and security intent

Production design requires a documented data classification and threat model. Expected controls include organization isolation, least-privilege roles, case-scoped authorization, separation of duties, step-up authorization for release, managed service identities, short sessions, and periodic access review.

Sensitive values should be encrypted in transit and at rest with managed keys and an auditable rotation process. Logs, traces, search projections, analytics, test fixtures, and support tools must redact protected fields. Uploads require content-type validation, malware scanning, quarantine, size limits, and download authorization. Export is a distinct permission with rate limits and a visible audit event.

Audit events should record organization, case, actor or service identity, command, reason, before and after revision, source references, rule-pack version, result, and a policy-defined timestamp. Integrity protection, retention, lawful deletion, access logging, and independent recovery testing remain production decisions.

## Reliability and degraded operation

The release path should fail closed when identity, authorization, source freshness, rule-pack integrity, or input binding cannot be established. Reads can remain available with a visible last-synchronized time. Every external call needs a deadline; retries must be bounded, jittered, and safe. Circuit breakers and separately scoped kill switches limit incident blast radius.

Manual mode uses numbered packets under an approved business-continuity policy. It pauses release, records custody, and creates a reconciliation obligation. On restoration, packets are inventoried and entered in order with optimistic conflict checks and independent review. No manual event is considered reconciled until it has a durable audit reference.

Service-level objectives, recovery time and recovery point objectives, capacity assumptions, maintenance windows, alert ownership, regional strategy, backup retention, and provider escalation paths must be decided with the operating organization. The demo does not invent them.

## Policy and template lifecycle

Rule packs and user-facing templates are immutable, versioned artifacts with owners, test fixtures, review evidence, approval, effective dates, scheduled activation, and retirement. Promotion follows `draft → reviewed → approved → scheduled → active → retired`. Existing decisions retain the version used at the time. Rollback activates a prior approved version; it does not rewrite history.

Jurisdiction-specific rules require legal and operational approval. A product engineer cannot infer them from sample cases. Localization requires content review and accessible alternatives, not only translation.

## Launch gates

Before sensitive data or official workflow enters the system, the following evidence is required:

- Approved authority model, separation of duties, data classification, retention schedule, jurisdiction policy, and incident ownership.
- Representative workflow acceptance with desk users, reviewers, records staff, accessibility participants, and support operators.
- Threat model, privacy assessment, dependency review, penetration test, access review procedure, and export abuse testing.
- Contract tests against authorized provider sandboxes, idempotency and conflict tests, failure injection, restore testing, and a full manual-mode reconciliation exercise.
- Measured service objectives, dashboards, alerts, on-call runbooks, support escalation, audit review, and a rehearsed rollback.
- A synthetic-data pilot followed by a narrowly scoped, explicitly authorized cohort with exit criteria and a stop decision.

Production readiness is an organizational decision supported by evidence. A passing build, polished interface, or successful demo is not sufficient.
