# Everstead implementation plan

## Product outcome

Build a credible synthetic demonstration of the Everstead Certificate & Clearance Desk. The product gives desk teams one operational view of case progress, exceptions, evidence lineage, review, and release readiness while leaving EDRS and the case system as systems of record.

## Non-negotiable principles

- Make the workflow legible in under a minute: priority, due date, owner, blockers, track progress, and release state are visible at a glance.
- Keep claims narrow. Labels describe recorded workflow actions and never imply legal validity or guaranteed compliance.
- Make release lineage explainable. Every issue action is tied to a stable input snapshot and later changes are visible.
- Use synthetic data only. No production credentials, APIs, copied records, or realistic government identifiers enter the demo.
- Preserve an accessible baseline: semantic controls, keyboard operation, sufficient contrast, readable responsive layouts, reduced-motion support, and clear text alongside color.
- Keep the demo deployable as a static Next.js export. No server or secret is required for the primary experience.

## Staged delivery

### Stage A — foundation

Define the contract, pure TypeScript domain core, fixed clock, personas, seven-track model, board precedence, release binding/invalidation, commands, selectors, ten deterministic cases, static-export shell, design tokens, contract tests, CI, and Vercel configuration.

Acceptance: ten synthetic cases cover all board lanes; stale writes are rejected; issued releases invalidate when bound inputs change; archived cases are hidden; copy states the system boundary; CI type-checks, tests, and exports the site.

### Stage B — application shell and navigation

Add persistent persona switcher, responsive navigation, board/list views, global search, filters, saved views, command palette, notification surface, empty/error states, and URL-addressable case routes. Preserve local state in a versioned browser repository with reset-to-seed.

Acceptance: keyboard-only use reaches every action; filters and persona survive refresh; all routes export statically; seed reset is obvious and reversible.

### Stage C — case workspace

Add a case header, SLA and ownership controls, seven-track navigator, evidence index, activity timeline, notes, requester action panel, blocker management, side-by-side source comparison, and guided review decisions. Include optimistic conflict handling and an audit explanation for every derived status.

Acceptance: a coordinator can take a case from intake to review; a reviewer can request action or approve; changes append clear audit events; no destructive action is ambiguous.

### Stage D — release desk

Add readiness checklist, binding preview, fingerprint display, issue confirmation, printable synthetic certificate/clearance preview, invalidation banner, rebind flow, and release history. Make source revisions and changed fields explicit.

Acceptance: issuance is impossible until eligible; a relevant post-issue edit visibly invalidates the release; rebinding creates a distinct release lineage; print/export artifacts carry a synthetic-demo watermark.

### Stage E — operational intelligence

Add workload summary, aging and due-date views, bottleneck analysis by track, exception queue, reviewer capacity, jurisdiction trends, and safe CSV export of synthetic data. Explain each metric and its clock boundary; do not imply forecasts or legal conclusions.

Acceptance: every number traces to cases/selectors; filters apply consistently; charts retain table alternatives; no metric is presented as an official statistic.

### Stage F — polish and assurance

Run accessibility checks, responsive/browser QA, content review, interaction regression tests, static-export validation, performance checks, security review, dependency review, and deployment smoke tests. Add an in-product demo guide and scenario scripts for each persona.

Acceptance: no critical accessibility findings; no secrets or network dependency; deterministic reset works; core scenario tests pass; deployment exposes a clear synthetic-data disclaimer.

## Feature inventory

The target experience includes board and list modes; cross-case search; priority, jurisdiction, owner, track, blocker, due-date, and release filters; saved views; bulk assignment; case creation; duplicate detection; due-date calculation; owner handoff; per-track evidence and decisions; source provenance; revision comparison; requester actions; blockers; comments and mentions; activity/audit history; readiness checks; release binding, issuance, invalidation, rebind, and print preview; workload, aging, bottleneck, and exception dashboards; persona tours; notifications; keyboard shortcuts; undo where safe; import/export of synthetic fixtures; offline-friendly static behavior; reset; responsive layouts; accessible alternatives; and scenario-driven tests.

Features involving live EDRS, case systems, identity, notifications, document storage, or official issuance remain adapter contracts until a separately secured service exists.

## Architecture

- `app/`: Next.js App Router UI, statically exported.
- `packages/domain-core/`: framework-free types, rules, commands, selectors, and fixed clock.
- `packages/seed/`: deterministic synthetic fixtures and scenarios.
- `tests/`: contract-level domain tests first; focused interaction tests as UI behavior grows.
- Browser repository (later stage): versioned serialization and migration around domain values.
- Provider adapters (future): narrow translation boundary; no provider shape leaks into domain types.

State flows in one direction: UI intent → case-scoped, persona-scoped command → pure domain result → browser repository → selectors → UI. Derived board state is never stored. Release readiness and validity have one implementation in the domain package. Decedent, informant, evidence provenance, and append-only release attempts remain distinct domain concepts.

## Delivery and review gates

Each stage should be independently reviewable and deployable. A stage is complete when its focused tests, type check, static export, accessibility smoke check, copy review, and deployment smoke test pass. Review should challenge domain invariants, unsafe claims, privacy, confusing exceptions, keyboard behavior, responsive layouts, and whether the smallest useful implementation can be maintained.

Open production decisions include the authority model, provider contracts, retention policy, sensitive-data classification, audit retention, jurisdiction-specific rules, timezone policy, SLA definitions, official document generation, signing, and disaster recovery. The demo must not invent answers to these questions.
