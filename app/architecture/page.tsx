import { PageIntro, PageShell, styles } from "../../components/secondary/PageShell";

const modules = [
  ["Experience", "Role-aware desk, case workspace, final check, requester views, operational reporting, and accessible print surfaces."],
  ["Domain core", "Pure rules for commands, progress, board precedence, readiness, binding, invalidation, and audit explanations."],
  ["Repository", "Versioned case storage, optimistic concurrency, append-only audit events, migrations, and deterministic recovery."],
  ["Integration adapters", "Narrow provider contracts for authoritative systems, document storage, identity, notification, and exports."],
];

export default function ArchitecturePage() {
  return <PageShell>
    <PageIntro eyebrow="Reference architecture" title="A production design that earns trust in layers." description="This page describes a proposed architecture and delivery gates. Only the static demonstration and its framework-free domain rules are implemented in this repository." flag="Not built — design intent" />
    <section className={styles.section}>
      <div className={styles.sectionHead}><h2>Bounded modules</h2><p>Provider shapes stop at adapters. Derived status is calculated by the domain core. Each write carries actor, case revision, and source context so conflicts and lineage can be explained.</p></div>
      <div className={styles.grid4}>{modules.map(([title, body]) => <article className={styles.card} key={title}><h3>{title}</h3><p>{body}</p></article>)}</div>
    </section>
    <section className={styles.section}>
      <div className={styles.sectionHead}><h2>Security and privacy intent</h2><p>Controls must be validated against a real data classification, authority model, and retention policy before any sensitive record enters the system.</p></div>
      <div className={styles.grid3}><article className={styles.card}><h3>Least privilege</h3><p>Organization isolation, case-scoped roles, step-up authorization for release actions, short sessions, and reviewed service identities.</p></article><article className={styles.card}><h3>Data protection</h3><p>Encryption in transit and at rest, managed keys, sensitive-field redaction, controlled exports, malware scanning, and retention enforcement.</p></article><article className={styles.card}><h3>Evidence and audit</h3><p>Append-only events, actor attribution, revision hashes, clock policy, signed release artifacts, access logs, and independently tested recovery.</p></article></div>
    </section>
    <section className={styles.section}>
      <div className={styles.sectionHead}><h2>Reliability model</h2><p>Release workflow should fail closed when authority, freshness, or binding cannot be established. Read-only and manual modes remain legible during dependency outages.</p></div>
      <div className={styles.grid2}><article className={styles.card}><h3>Operating targets to decide</h3><ul><li>Service-level objectives by workflow</li><li>Recovery time and recovery point objectives</li><li>Provider timeout and retry budgets</li><li>Backup validation and regional recovery</li><li>Alert ownership and incident escalation</li></ul></article><article className={styles.card}><h3>Designed safeguards</h3><ul><li>Idempotent commands and outbox delivery</li><li>Optimistic case revisions</li><li>Circuit breakers and kill switches</li><li>Explicit stale-source state</li><li>Manual packet with reconciliation queue</li></ul></article></div>
    </section>
    <section className={styles.section}>
      <div className={styles.sectionHead}><h2>Launch gates</h2><p>A production pilot should not depend on a polished demo. These decisions and proofs are required before expanding access or data scope.</p></div>
      <div className={styles.stepList}><article className={styles.step}><div><h3>Authority and policy sign-off</h3><p>Approve roles, separation of duties, data classification, retention, jurisdiction rules, and the legal meaning of each release action.</p></div></article><article className={styles.step}><div><h3>Threat and failure validation</h3><p>Complete threat modeling, provider failure exercises, access reviews, recovery tests, and independent security assessment.</p></div></article><article className={styles.step}><div><h3>Workflow acceptance</h3><p>Run representative cases with desk staff, accessibility testing, reconciliation drills, and measurable exit criteria.</p></div></article><article className={styles.step}><div><h3>Controlled pilot</h3><p>Use synthetic data first, then a narrowly scoped authorized cohort with observability, support ownership, and a rehearsed rollback.</p></div></article></div>
    </section>
  </PageShell>;
}
