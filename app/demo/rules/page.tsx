import { DemoSurface, PageIntro, styles } from "../../../components/secondary/PageShell";

const packs = [
  { title: "North Harbor example", version: "Draft 0.4", review: "Pending policy review", scope: "Seed jurisdiction", rules: ["Seven tracks require an explicit decision", "Changed evidence returns its track to collection", "Open blockers prevent release binding"] },
  { title: "Pine County example", version: "Draft 0.2", review: "Pending operations review", scope: "Seed jurisdiction", rules: ["Expedited work remains visibly labeled", "Every approval references recorded evidence", "Release is disabled during a source outage"] },
  { title: "Lake Borough example", version: "Draft 0.1", review: "Unapproved concept", scope: "Seed jurisdiction", rules: ["Current revisions must match the bound snapshot", "Invalidated attempts remain in history", "Manual packets reconcile before closure"] },
];

export default function RulesPage() {
  return <DemoSurface>
    <PageIntro eyebrow="Policy configuration" title="Rules should be reviewable before they are runnable." description="These illustrative packs show how jurisdiction and operating policy could be versioned. They are fictional, incomplete, and not legal or compliance guidance." flag="Fictional rules — do not use" />
    <p className={styles.notice}>A production rule pack needs a named policy owner, legal and operational review, test cases, an effective date, a controlled promotion path, and rollback support.</p>
    <section className={styles.section}><div className={styles.grid3}>{packs.map((pack) => <article className={styles.card} key={pack.title}><div className={styles.ruleMeta}><span className={styles.pillWarn + " " + styles.pill}>{pack.version}</span><span className={styles.pill}>{pack.scope}</span></div><h2>{pack.title}</h2><p>{pack.review}</p><ul>{pack.rules.map((rule) => <li key={rule}>{rule}</li>)}</ul></article>)}</div></section>
    <section className={styles.section}><div className={styles.sectionHead}><h2>Safe promotion path</h2><p>Draft → reviewed → approved → scheduled → active → retired. Every transition records actor, reason, time, source revision, and test evidence; existing releases keep the pack version they used.</p></div></section>
  </DemoSurface>;
}
