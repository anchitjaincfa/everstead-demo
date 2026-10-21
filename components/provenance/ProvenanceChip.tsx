import styles from "../case/case.module.css";
import type { EvidenceRef } from "@everstead/domain-core";

const labels: Record<EvidenceRef["epistemicClass"], string> = {
  authoritative_source: "Authoritative source",
  submitted_copy: "Submitted copy",
  attestation: "Attestation",
  derived: "Derived",
};

export function ProvenanceChip({ kind }: { kind: EvidenceRef["epistemicClass"] }) {
  return <span className={`${styles.provenanceChip} ${styles[kind]}`}>{labels[kind]}</span>;
}

export function EvidenceCount({ count }: { count: number }) {
  return <span className={styles.countMarker} aria-label={`${count} evidence reference${count === 1 ? "" : "s"}`}>{count}</span>;
}
