import type { EvidenceRef } from "@everstead/domain-core";
import { ProvenanceChip } from "./ProvenanceChip";
import styles from "../case/case.module.css";

const sourceNames: Record<EvidenceRef["source"], string> = {
  edrs: "EDRS reference",
  case_system: "Case system",
  upload: "Uploaded reference",
  attestation: "Recorded attestation",
};

export function EvidenceCard({ evidence }: { evidence: EvidenceRef }) {
  return (
    <article className={styles.evidenceCard}>
      <div className={styles.rowBetween}>
        <div>
          <p className={styles.kicker}>{sourceNames[evidence.source]}</p>
          <h4>{evidence.label}</h4>
        </div>
        <ProvenanceChip kind={evidence.epistemicClass} />
      </div>
      <dl className={styles.compactFacts}>
        <div><dt>Source reference</dt><dd>{evidence.externalRef}</dd></div>
        <div><dt>Revision</dt><dd>r{evidence.revision}</dd></div>
        <div><dt>Received</dt><dd>{new Date(evidence.receivedAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "America/New_York" })} ET</dd></div>
      </dl>
      <p className={styles.boundaryCopy}>This records provenance and revision metadata. Everstead does not independently verify the source record.</p>
    </article>
  );
}
