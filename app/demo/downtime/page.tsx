import Link from "next/link";
import { DemoSurface, PageIntro, styles } from "../../../components/secondary/PageShell";

export default function DowntimePage() {
  return <DemoSurface>
    <PageIntro eyebrow="Continuity mode" title="Keep the desk safe when dependencies are unavailable." description="This illustrative runbook shifts work to a numbered manual packet, pauses releases, and creates a reconciliation obligation. It is not an approved business-continuity plan." flag="Manual mode — example only" />
    <div className={styles.notice}>Simulated condition: authoritative source unavailable. New release actions are disabled. Existing screen data may be stale and must not be treated as verified.</div>
    <section className={styles.section}>
      <div className={styles.sectionHead}><h2>Manual packet</h2><p>Print a fresh packet for each case. Record only the minimum required information, keep the numbered pages together, and follow the organization’s approved sensitive-data handling policy.</p></div>
      <div className={styles.grid3}>
        <article className={styles.card}><span className={styles.number}>Packet 1</span><h3>Intake cover sheet</h3><p>Case reference, timestamps, request channel, owner, page count, and custody acknowledgments.</p><div className={styles.actions}><a className={styles.secondary} href="#packet-note">Packet instructions</a></div></article>
        <article className={styles.card}><span className={styles.number}>Packet 2</span><h3>Track worksheet</h3><p>Seven-track checklist with evidence references, reviewer initials, open questions, and source freshness.</p><div className={styles.actions}><a className={styles.secondary} href="#packet-note">Packet instructions</a></div></article>
        <article className={styles.card}><span className={styles.number}>Packet 3</span><h3>Reconciliation log</h3><p>Field-level entry log for restoring work, resolving conflicts, and attaching the manual packet reference.</p><div className={styles.actions}><a className={styles.secondary} href="#reconcile">View sequence</a></div></article>
      </div>
      <p className={styles.notice} id="packet-note">Demo packet downloads are intentionally omitted: real forms require policy approval, records controls, accessibility review, version ownership, and secure distribution.</p>
    </section>
    <section className={styles.section} id="reconcile"><div className={styles.sectionHead}><h2>Return-to-service sequence</h2><p>Restoring a dependency does not automatically make manual work current. An authorized coordinator reconciles each packet before normal release controls resume.</p></div><div className={styles.stepList}><article className={styles.step}><div><h3>Confirm service health</h3><p>Operations owner confirms provider stability and communicates the authoritative restoration time.</p></div></article><article className={styles.step}><div><h3>Freeze and inventory packets</h3><p>Number every packet, record custody, and prevent parallel entry while reconciliation is assigned.</p></div></article><article className={styles.step}><div><h3>Enter with conflict checks</h3><p>Apply manual events in order; stop when current system data differs and route the conflict for review.</p></div></article><article className={styles.step}><div><h3>Review and close</h3><p>A second person verifies entry, attaches the packet reference, resolves stale bindings, and records disposition.</p></div></article></div><div className={styles.actions}><Link className={styles.secondary} href="/demo/settings">View kill switches</Link><Link className={styles.secondary} href="/demo/retort">Return to final check</Link></div></section>
  </DemoSurface>;
}
