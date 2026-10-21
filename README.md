# Everstead demo

Everstead is a synthetic **Certificate & Clearance Desk** demonstration. It coordinates intake, evidence references, review, exceptions, and release readiness. It does not replace EDRS or the underlying case system, and an EDRS label does not mean Everstead independently verified a record.

All people, organizations, references, and case details in this repository are fictional.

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
Synthetic product demo for Everstead Certificate &amp; Clearance Desk
