"use client";

import { useState } from "react";
import styles from "./Secondary.module.css";

type State = "pass" | "stale" | "revoked";
const states: Record<State, { label: string; detail: string; rows: Array<[string, string, "ok" | "warn" | "danger"]> }> = {
  pass: { label: "Eligible in this simulation", detail: "All required tracks match the bound input snapshot. A human release decision would still be required.", rows: [["Identity track", "Approved · revision 4", "ok"], ["Medical certification", "Approved · revision 7", "ok"], ["Disposition authorization", "Approved · revision 3", "ok"], ["Release binding", "Matches current inputs", "ok"]] },
  stale: { label: "Blocked — source is stale", detail: "The recorded medical source has changed since review. Refresh and review before creating a new binding.", rows: [["Identity track", "Approved · revision 4", "ok"], ["Medical certification", "Source revision 8 available", "warn"], ["Disposition authorization", "Approved · revision 3", "ok"], ["Release binding", "Snapshot no longer current", "warn"]] },
  revoked: { label: "Prior release revoked", detail: "A bound input changed after the simulated release. The prior artifact remains in history but must not be treated as current.", rows: [["Identity track", "Legal name amended", "danger"], ["Medical certification", "Approved · revision 7", "ok"], ["Disposition authorization", "Approved · revision 3", "ok"], ["Release binding", "Invalidated by later event", "danger"]] },
};

export function RetortCheck() {
  const [active, setActive] = useState<State>("pass");
  const selected = states[active];
  return <div className={styles.workbench}>
    <div className={styles.workbenchHead}><div><h2>Case EVS-1047 · final check</h2><p>Fictional case · fixed demo clock · no release will be issued</p></div><span className={`${styles.pill} ${active === "stale" ? styles.pillWarn : active === "revoked" ? styles.pillDanger : ""}`}>{selected.label}</span></div>
    <div className={styles.tabs} role="group" aria-label="Choose simulated release state">
      {(["pass", "stale", "revoked"] as State[]).map((state) => <button className={`${styles.tab} ${active === state ? styles.tabActive : ""}`} onClick={() => setActive(state)} key={state} type="button">{state === "pass" ? "Passing check" : state === "stale" ? "Stale source" : "Revoked release"}</button>)}
    </div>
    <p className={styles.notice}>{selected.detail}</p>
    <div className={styles.checkList}>{selected.rows.map(([title, note, tone]) => <div className={styles.checkRow} key={title}><span className={`${styles.checkIcon} ${tone === "warn" ? styles.checkIconWarn : tone === "danger" ? styles.checkIconDanger : ""}`} aria-hidden="true">{tone === "ok" ? "✓" : "!"}</span><div><strong>{title}</strong><small>{note}</small></div><span className={styles.pill}>{tone === "ok" ? "Current" : tone === "warn" ? "Review needed" : "Invalid"}</span></div>)}</div>
  </div>;
}
