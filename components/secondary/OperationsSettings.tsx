"use client";

import { useState } from "react";
import styles from "./Secondary.module.css";

const defaults = { invitations: true, exports: false, release: true };

export function OperationsSettings() {
  const [switches, setSwitches] = useState(defaults);
  const toggle = (key: keyof typeof defaults) => setSwitches((current) => ({ ...current, [key]: !current[key] }));
  return <div className={styles.grid2} style={{ marginTop: 30 }}>
    <section className={styles.workbench} style={{ marginTop: 0 }}>
      <div className={styles.workbenchHead}><div><h2>Operational kill switches</h2><p>Local simulation · changes reset on refresh</p></div><span className={styles.pillWarn + " " + styles.pill}>Illustrative</span></div>
      <div className={styles.setting}><div><strong>Requester invitations</strong><p>Pause creation of new external invitation links.</p></div><button type="button" role="switch" aria-checked={switches.invitations} aria-label="Requester invitations" className={`${styles.toggle} ${switches.invitations ? styles.toggleOn : ""}`} onClick={() => toggle("invitations")} /></div>
      <div className={styles.setting}><div><strong>Synthetic CSV export</strong><p>Control workspace exports independently of case access.</p></div><button type="button" role="switch" aria-checked={switches.exports} aria-label="Synthetic CSV export" className={`${styles.toggle} ${switches.exports ? styles.toggleOn : ""}`} onClick={() => toggle("exports")} /></div>
      <div className={styles.setting}><div><strong>Release actions</strong><p>Fail closed during authority, provider, or integrity incidents.</p></div><button type="button" role="switch" aria-checked={switches.release} aria-label="Release actions" className={`${styles.toggle} ${switches.release ? styles.toggleOn : ""}`} onClick={() => toggle("release")} /></div>
    </section>
    <section className={styles.workbench} style={{ marginTop: 0 }}>
      <div className={styles.workbenchHead}><div><h2>Deterministic templates</h2><p>Example configuration, pending policy approval</p></div><span className={styles.pill}>Versioned</span></div>
      <div className={styles.setting}><div><strong>Standard evidence request</strong><p>Template EVT-REQUEST-01 · revision 6 · English</p></div><span className={styles.pill}>Active example</span></div>
      <div className={styles.setting}><div><strong>Source change notice</strong><p>Template EVT-STALE-02 · revision 3 · English</p></div><span className={styles.pill}>Active example</span></div>
      <div className={styles.setting}><div><strong>Downtime reconciliation</strong><p>Template EVT-DOWN-01 · revision 2 · printable</p></div><span className={styles.pillWarn + " " + styles.pill}>Draft</span></div>
      <p className={styles.notice}>Production templates need owner approval, effective dates, immutable revision history, locale review, and an auditable promotion workflow.</p>
    </section>
  </div>;
}
