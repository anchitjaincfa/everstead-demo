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
      <div className={styles.setting}><div><strong>Requester invitations</strong><p>When paused, the example would reject creation of new external invitation links.</p></div><div><button type="button" role="switch" aria-checked={switches.invitations} aria-label={`Requester invitations: ${switches.invitations ? "enabled" : "paused"}`} className={`${styles.toggle} ${switches.invitations ? styles.toggleOn : ""}`} onClick={() => toggle("invitations")} /><span className={styles.toggleState}>{switches.invitations ? "Enabled" : "Paused"}</span></div></div>
      <div className={styles.setting}><div><strong>Synthetic CSV export</strong><p>When blocked, the example would remove export actions while preserving case access.</p></div><div><button type="button" role="switch" aria-checked={switches.exports} aria-label={`Synthetic CSV export: ${switches.exports ? "enabled" : "blocked"}`} className={`${styles.toggle} ${switches.exports ? styles.toggleOn : ""}`} onClick={() => toggle("exports")} /><span className={styles.toggleState}>{switches.exports ? "Enabled" : "Blocked"}</span></div></div>
      <div className={styles.setting}><div><strong>Release actions</strong><p>When paused, the example would reject binding and issuing while review stays available.</p></div><div><button type="button" role="switch" aria-checked={switches.release} aria-label={`Release actions: ${switches.release ? "enabled" : "paused"}`} className={`${styles.toggle} ${switches.release ? styles.toggleOn : ""}`} onClick={() => toggle("release")} /><span className={styles.toggleState}>{switches.release ? "Enabled" : "Paused"}</span></div></div>
      <div className={styles.effectList} aria-live="polite" aria-atomic="true">
        <p><strong>Current local effect:</strong> invitations {switches.invitations ? "accepted" : "rejected"}; export {switches.exports ? "available" : "blocked"}; release actions {switches.release ? "accepted" : "rejected"}.</p>
        <p>These switches change this illustration only. They do not persist, call a backend, or alter the board.</p>
      </div>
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
