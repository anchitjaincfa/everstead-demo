"use client";

import { useState } from "react";
import styles from "./Secondary.module.css";

export function InformantPreview() {
  const [relationship, setRelationship] = useState("");
  const [submitted, setSubmitted] = useState(false);
  return <div className={styles.grid2} style={{ marginTop: 30 }}>
    <section className={styles.workbench} style={{ marginTop: 0 }}>
      <div className={styles.workbenchHead}><div><h2>Preview controls</h2><p>Local-only interaction; nothing is transmitted or saved</p></div><span className={styles.pill}>Write-only pattern</span></div>
      <div className={styles.formGrid}>
        <div className={`${styles.field} ${styles.fieldFull}`}><label htmlFor="relationship">Fictional relationship response</label><select id="relationship" value={relationship} onChange={(event) => { setRelationship(event.target.value); setSubmitted(false); }}><option value="">Choose an example</option><option>Spouse</option><option>Adult child</option><option>Authorized representative</option></select></div>
        <div className={`${styles.field} ${styles.fieldFull}`}><label htmlFor="preview-note">Optional note</label><textarea id="preview-note" placeholder="Example text only. Do not enter personal information." /></div>
      </div>
      <p className={styles.notice}>The requester can submit a new response but cannot view case records, internal notes, evidence, or previous values. In production, access would require a short-lived, case-scoped invitation.</p>
    </section>
    <section className={styles.preview} aria-label="Phone preview">
      <div className={styles.phone}><div className={styles.phoneScreen}><span className={styles.flag}>Synthetic preview</span><h3>One detail is needed</h3><p>Your coordinator requested your relationship to the person named in your invitation. This page does not display case information.</p><input aria-label="Current response" readOnly value={relationship} placeholder="No response selected" /><button disabled={!relationship || submitted} onClick={() => setSubmitted(true)} type="button">{submitted ? "Example submitted" : "Submit response"}</button><div aria-live="polite">{submitted && <div className={styles.result}>Received in this local preview. The value is unverified until reviewed by an authorized coordinator.</div>}</div></div></div>
    </section>
  </div>;
}
