import Link from "next/link";
import { PageShell, styles } from "../components/secondary/PageShell";

const workflow = [
  ["01", "See the whole desk", "A shared queue makes ownership, due dates, blockers, and review state visible without turning email into a shadow case system."],
  ["02", "Review with context", "Evidence references, revisions, and decisions stay attached to the track they concern, with a human reviewer responsible for approval."],
  ["03", "Release with lineage", "A final check binds the release attempt to a specific input snapshot and marks that binding invalid when relevant inputs change."],
];

export default function Home() {
  return (
    <PageShell>
      <section className={styles.hero}>
        <div>
          <p className={styles.eyebrow}>Certificate &amp; clearance operations</p>
          <h1 className={styles.title}>A steadier path from intake to release.</h1>
          <p className={styles.lede}>Everstead is a product concept for coordinating evidence, review, exceptions, and release readiness around the systems your team already trusts.</p>
          <div className={styles.actions}>
            <Link className={styles.primary} href="/demo">Explore the synthetic workspace</Link>
            <Link className={styles.secondary} href="/architecture">Read the design intent</Link>
          </div>
        </div>
        <aside className={styles.heroAside}><strong>Know what needs attention.</strong><p>The demo uses ten fictional cases and a fixed clock. It contains no production integrations, government records, or official documents.</p></aside>
      </section>
      <section className={styles.section}>
        <div className={styles.sectionHead}><h2>One desk, fewer hidden handoffs.</h2><p>Certificate and clearance work crosses people, evidence, systems, and deadlines. The coordination burden often lands in inboxes and personal checklists. Everstead’s design keeps the operational story visible while preserving the authority of existing systems.</p></div>
        <div className={styles.grid3}>{workflow.map(([number, title, body]) => <article className={styles.card} key={number}><span className={styles.number}>{number}</span><h3>{title}</h3><p>{body}</p></article>)}</div>
      </section>
      <section className={styles.section}>
        <div className={styles.sectionHead}><h2>A clear boundary around the demo.</h2><p>Trust starts with saying what exists today. Every product surface repeats the relevant boundary near the action, not only in a footer.</p></div>
        <div className={styles.compare}>
          <div><h3>Demonstrated here</h3><ul><li>Deterministic fictional cases</li><li>Explainable workflow and readiness rules</li><li>Simulated review and release states</li><li>Degraded-mode operating guidance</li><li>Static, browser-based product walkthrough</li></ul></div>
          <div><h3>Requires production delivery</h3><ul><li>EDRS and case-system integrations</li><li>Identity, roles, and organization tenancy</li><li>Encrypted document storage and retention</li><li>Jurisdiction-approved rule configuration</li><li>Operational monitoring and disaster recovery</li></ul></div>
        </div>
      </section>
      <section className={styles.section}>
        <div className={styles.sectionHead}><h2>Explore the operating model.</h2><p>Start with the desk, then inspect the simulated final check, a write-only informant view, fictional rules, safety controls, and the downtime packet.</p></div>
        <div className={styles.grid3}>
          <Link className={styles.card} href="/demo" style={{ textDecoration: "none", color: "inherit" }}><h3>Operations workspace</h3><p>See cases move through visible lanes based on deterministic domain rules.</p></Link>
          <Link className={styles.card} href="/demo/retort" style={{ textDecoration: "none", color: "inherit" }}><h3>Final check</h3><p>Compare current and invalidated release states derived from synthetic cases.</p></Link>
          <Link className={styles.card} href="/demo/informant/preview" style={{ textDecoration: "none", color: "inherit" }}><h3>Requester preview</h3><p>Try the narrow, write-only channel without displaying case data.</p></Link>
          <Link className={styles.card} href="/demo/rules" style={{ textDecoration: "none", color: "inherit" }}><h3>Illustrative rules</h3><p>Review fictional draft packs and the proposed approval lifecycle.</p></Link>
          <Link className={styles.card} href="/demo/settings" style={{ textDecoration: "none", color: "inherit" }}><h3>Operations controls</h3><p>Explore local kill switches and deterministic template examples.</p></Link>
          <Link className={styles.card} href="/demo/downtime" style={{ textDecoration: "none", color: "inherit" }}><h3>Downtime mode</h3><p>See the manual packet, reconciliation sequence, and safe operating constraints.</p></Link>
        </div>
      </section>
    </PageShell>
  );
}
