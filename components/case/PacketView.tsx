"use client";

import Link from "next/link";
import { TRACK_IDS, currentRelease, personaCan, releaseFingerprint, selectCaseProgress, type CaseFile } from "@everstead/domain-core";
import { useDemo } from "@/components/demo/DemoProvider";
import styles from "./case.module.css";

const names = { intake: "Intake", identity: "Identity", authority: "Authority", record: "Record", fees: "Fees", clearances: "Clearances", release: "Release" };

export function PacketView({ initialCase }: { initialCase: CaseFile }) {
  const { cases, persona } = useDemo();
  const caseFile = cases.find((item) => item.id === initialCase.id) ?? initialCase;
  const progress = selectCaseProgress(caseFile);
  const release = currentRelease(caseFile);
  const canReadAudit = personaCan(persona, "audit:read");
  if (persona === "requester") return <div className={styles.accessMessage}><h1>Packet unavailable</h1><p>Printable internal coordination packets are limited to desk personas.</p><Link href={`/demo/case/${caseFile.id}`}>Return to request status</Link></div>;

  return <div className={styles.packetPage}>
    <div className={styles.packetControls}><Link href={`/demo/case/${caseFile.id}`}>← Return to workspace</Link><span>Use browser print · ⌘P / Ctrl+P</span></div>
    <article className={styles.packet}>
      <div className={styles.watermark}>SYNTHETIC DEMO · NOT AN OFFICIAL RECORD</div>
      <header className={styles.packetHeader}><div><p className={styles.kicker}>Everstead · coordination packet</p><h1>{caseFile.reference}</h1><p>Certificate &amp; clearance desk summary</p></div><div><strong>{progress.approved} / {progress.total}</strong><span>tracks satisfied</span></div></header>
      <section className={styles.packetSection}><h2>Case summary</h2><dl className={styles.packetFacts}><div><dt>Recorded name</dt><dd>{caseFile.decedent.displayName}</dd></div><div><dt>Jurisdiction</dt><dd>{caseFile.jurisdiction}</dd></div><div><dt>Request</dt><dd>{caseFile.requestType.replaceAll("_", " ")}</dd></div><div><dt>Priority</dt><dd>{caseFile.priority}</dd></div><div><dt>Requester</dt><dd>{caseFile.informant.displayName} · {caseFile.informant.relationship}</dd></div><div><dt>Owner</dt><dd>{caseFile.ownerId ?? "Unassigned"}</dd></div></dl></section>
      <section className={styles.packetSection}><h2>Track decisions and referenced evidence</h2><table className={styles.packetTable}><thead><tr><th>Track</th><th>Recorded state</th><th>Evidence ID / reference / provenance</th></tr></thead><tbody>{TRACK_IDS.map((trackId) => { const track = caseFile.tracks[trackId]; return <tr key={trackId}><td>{names[trackId]}</td><td>{track.status.replaceAll("_", " ")}</td><td>{track.evidence.map((item) => `${item.id} · ${item.externalRef} · r${item.revision} · ${item.source} · ${item.epistemicClass}`).join("; ") || "None recorded"}</td></tr>; })}</tbody></table></section>
      <section className={styles.packetSection}><h2>Exceptions and release lineage</h2><p><strong>Open blockers:</strong> {caseFile.blockers.filter((item) => !item.resolvedAt).map((item) => `${item.id}/${item.code}: ${item.summary}`).join("; ") || "None recorded"}</p>{canReadAudit ? <><p><strong>Current input fingerprint:</strong> {releaseFingerprint(caseFile)}</p><p><strong>Latest release attempt:</strong> {release ? `${release.id} · ${release.status} · saved fingerprint ${release.fingerprint}` : "No attempt recorded"}</p>{release?.invalidationReason && <p><strong>Invalidation:</strong> {release.invalidationReason}</p>}</> : <p><strong>Release lineage:</strong> Requires audit access for the selected persona.</p>}</section>
      <section className={styles.packetSection}><h2>Source boundary</h2><p>This packet summarizes synthetic workflow references. Everstead does not store the source documents shown here, independently verify their contents, or replace EDRS or another system of record. A source label records provenance only.</p></section>
      <footer className={styles.packetFooter}><span>Generated from current demo state · case version {caseFile.version}</span><span>Page 1 · synthetic demonstration</span></footer>
    </article>
  </div>;
}
