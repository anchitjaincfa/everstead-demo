# Everstead synthetic product demo

Everstead is a synthetic **Certificate & Clearance Desk** demonstration. It coordinates intake, evidence references, review, exceptions, and release readiness. It does not replace EDRS or the underlying case system, and an EDRS label does not mean Everstead independently verified a record.

All people, organizations, references, rule packs, events, and case details in this repository are fictional. No workflow here creates an official record, verifies a source, or issues a legally operative artifact.

## What is implemented

- A deterministic, framework-free domain core for case commands, board precedence, readiness, release binding, and invalidation.
- Ten synthetic cases and a fixed demo clock.
- A static Next.js product walkthrough: landing page, operations workspace, simulated final check, write-only requester preview, illustrative rules and controls, and downtime guidance.
- Contract tests, type checking, static export, and CI.

The [architecture reference](docs/ARCHITECTURE.md) separates the implemented demonstration from production design intent. Identity, production storage, authoritative-system integrations, notifications, official document generation, jurisdiction-approved policy, monitoring, and disaster recovery are not built.

## Local development

```sh
npm ci
npm run dev
```

The app uses Next.js static export. `npm run build` writes the deployable site to `out/`.

## Verification

```sh
npm run typecheck
npm test
npm run build
```

See [the domain contract](docs/CONTRACT.md) for invariants and [the delivery plan](docs/PLAN.md) for staged scope.

The demo includes a board, ten static case workspaces, source-lineage review, domain-backed release binding and issuance, and printable synthetic coordination packets. Release snapshots are visible to desk personas with case access; command-level audit history requires the separate `audit:read` capability.

See [the architecture reference](docs/ARCHITECTURE.md) for system boundaries, proposed production modules, security and reliability intent, and launch gates.
