import Link from "next/link";
import { DemoSurface, PageIntro, styles } from "../../../components/secondary/PageShell";
import { RetortCheck } from "../../../components/secondary/RetortCheck";

export default function RetortPage() {
  return <DemoSurface>
    <PageIntro eyebrow="Retort desk" title="A final check that can explain its answer." description="Compare current and invalidated releases available in the active synthetic workspace. The check follows the selected demo persona and clock; it does not determine legal validity or perform an official issuance." flag="Simulation — no release created" />
    <RetortCheck />
    <section className={styles.section}><div className={styles.sectionHead}><h2>Release is a controlled decision.</h2><p>A passing automated check is evidence for an authorized person, not a substitute for one. Production release would require identity, permissions, jurisdiction policy, provider freshness, and a durable audit event.</p></div><div className={styles.actions}><Link className={styles.secondary} href="/demo/rules">Inspect fictional rules</Link><Link className={styles.secondary} href="/demo/downtime">Open downtime mode</Link></div></section>
  </DemoSurface>;
}
