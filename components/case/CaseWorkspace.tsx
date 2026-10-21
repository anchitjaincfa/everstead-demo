"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { CaseFile, TrackId } from "@everstead/domain-core";
import { FIXED_DEMO_NOW, TRACK_IDS, selectCaseNextAction, selectCaseProgress, selectLaneReason } from "@everstead/domain-core";
import { EvidenceCard } from "../provenance/EvidenceCard";
import { EvidenceCount, ProvenanceChip } from "../provenance/ProvenanceChip";
import styles from "./case.module.css";

const trackLabels: Record<TrackId, string> = {
  intake: "Intake", identity: "Identity", authority: "Authority", record: "Record",
  fees: "Fees", clearances: "Clearances", release: "Release",
};

const statusLabels = {
  not_started: "Not started", collecting: "Collecting", needs_action: "Needs action",
  ready_for_review: "Ready for review", in_review: "In review", approved: "Approved", waived: "Waived",
};

const formatDate = (value: string) => new Date(value).toLocaleString("en-US", {
  month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/New_York",
});

function trackUnblocker(caseFile: CaseFile, id: TrackId) {
  const track = caseFile.tracks[id];
  if (track.status === "approved" || track.status === "waived") return "No action needed. This track satisfies readiness.";
  if (track.status === "needs_action") return "Route the recorded action to the requester, then review the new revision.";
  if (track.status === "ready_for_review") return "A review specialist must assess the referenced evidence.";
  if (track.status === "in_review") return "Complete the current review decision.";
  if (track.evidence.length === 0) return `Add a source reference for ${trackLabels[id].toLowerCase()}.`;
  return "Finish collection and submit this track for review.";
}

export function CaseWorkspace({ initialCase }: { initialCase: CaseFile }) {
  const [activeTrack, setActiveTrack] = useState<TrackId>(() => TRACK_IDS.find((id) => !["approved", "waived"].includes(initialCase.tracks[id].status)) ?? "release");
  const [showRelease, setShowRelease] = useState(false);
  const [conflictOpen, setConflictOpen] = useState(initialCase.id === "case-006");
  const [resolved, setResolved] = useState(false);
  const [chases, setChases] = useState<string[]>([]);
  const [releaseAccepted, setReleaseAccepted] = useState(false);
  const [bindingRecorded, setBindingRecorded] = useState(false);
  const progress = selectCaseProgress(initialCase);
  const lane = selectLaneReason(initialCase, FIXED_DEMO_NOW);
  const track = initialCase.tracks[activeTrack];
  const openBlockers = initialCase.blockers.filter((blocker) => !blocker.resolvedAt);
  const currentRelease = initialCase.releases.at(-1);
  const allEvidence = useMemo(() => TRACK_IDS.flatMap((id) => initialCase.tracks[id].evidence.map((item) => ({ ...item, trackId: id }))), [initialCase]);
  const releaseEligible = progress.approved === progress.total && openBlockers.length === 0;

  const addChase = () => setChases((items) => [...items, `Follow-up ${items.length + 1} recorded at demo clock · ${formatDate(FIXED_DEMO_NOW)}`]);

  return (
    <main className={styles.page}>
      <header className={styles.topbar}>
        <Link href="/demo" className={styles.backLink}>← Operations board</Link>
        <span className={styles.demoPill}>Synthetic demo</span>
      </header>

      <section className={styles.caseHeader} aria-labelledby="case-title">
        <div>
          <div className={styles.headerMeta}><span>{initialCase.reference}</span><span>{initialCase.jurisdiction}</span><span className={styles[initialCase.priority]}>{initialCase.priority}</span></div>
          <h1 id="case-title">{initialCase.decedent.displayName}</h1>
          <p>{initialCase.requestType.replaceAll("_", " ")} · requested by {initialCase.informant.displayName} ({initialCase.informant.relationship})</p>
        </div>
        <div className={styles.dueBox}>
          <span>Due</span><strong>{formatDate(initialCase.dueAt)} ET</strong>
          <small>Owner · {initialCase.ownerId ?? "Unassigned"}</small>
        </div>
      </section>

      {initialCase.archivedAt && <div className={styles.notice}>Archived {formatDate(initialCase.archivedAt)}. This workspace is read-only.</div>}
      {currentRelease?.status === "invalidated" && (
        <div className={styles.alert} role="status"><strong>Release inputs changed.</strong> {currentRelease.invalidationReason} The prior attempt remains in history; renewed review is required.</div>
      )}

      <section className={styles.nextAction} aria-label="Next action">
        <div><p className={styles.kicker}>Next best action</p><h2>{selectCaseNextAction(initialCase, FIXED_DEMO_NOW)}</h2><p>{lane.summary}</p></div>
        <div className={styles.progressSummary}><strong>{progress.approved}/{progress.total}</strong><span>tracks satisfied</span></div>
      </section>

      <div className={styles.workspace}>
        <aside className={styles.trackRail} aria-label="Case tracks">
          <p className={styles.kicker}>Seven-track checklist</p>
          {TRACK_IDS.map((id, index) => {
            const item = initialCase.tracks[id];
            return (
              <button key={id} className={`${styles.trackButton} ${activeTrack === id ? styles.activeTrack : ""}`} onClick={() => setActiveTrack(id)} aria-pressed={activeTrack === id}>
                <span className={styles.trackIndex}>{index + 1}</span>
                <span><strong>{trackLabels[id]}</strong><small>{statusLabels[item.status]}</small></span>
                <EvidenceCount count={item.evidence.length} />
              </button>
            );
          })}
        </aside>

        <section className={styles.mobileAccordion} aria-label="Case tracks">
          <p className={styles.kicker}>Seven-track checklist</p>
          {TRACK_IDS.map((id, index) => {
            const item = initialCase.tracks[id];
            return <details key={id} open={id === activeTrack} onToggle={(event) => event.currentTarget.open && setActiveTrack(id)}><summary><span>{index + 1}. {trackLabels[id]}</span><span>{statusLabels[item.status]} · {item.evidence.length}</span></summary><div><div className={styles.unblocker}><span>What unblocks this</span><strong>{trackUnblocker(initialCase, id)}</strong></div>{item.evidence.length ? item.evidence.map((evidence) => <EvidenceCard key={evidence.id} evidence={evidence} />) : <p className={styles.muted}>No evidence references recorded.</p>}</div></details>;
          })}
        </section>

        <div className={styles.mainColumn}>
          <section className={styles.panel}>
            <div className={styles.rowBetween}>
              <div><p className={styles.kicker}>Track {TRACK_IDS.indexOf(activeTrack) + 1} of 7</p><h2>{trackLabels[activeTrack]}</h2></div>
              <span className={`${styles.status} ${styles[track.status]}`}>{statusLabels[track.status]}</span>
            </div>
            <div className={styles.unblocker}><span>What unblocks this</span><strong>{trackUnblocker(initialCase, activeTrack)}</strong></div>
            <div className={styles.evidenceHeading}><h3>Evidence & source review</h3><span>{track.evidence.length} reference{track.evidence.length === 1 ? "" : "s"}</span></div>
            {track.evidence.length ? <div className={styles.evidenceGrid}>{track.evidence.map((item) => <EvidenceCard key={item.id} evidence={item} />)}</div> : <div className={styles.emptyState}><strong>No evidence references yet</strong><p>Add a reference from a source system or recorded submission. Source files are intentionally absent from this demo.</p></div>}
          </section>

          <section className={styles.panel}>
            <div className={styles.rowBetween}><div><p className={styles.kicker}>Coordination</p><h2>Chase log & escalation</h2></div><button className={styles.secondaryButton} onClick={addChase}>Record follow-up</button></div>
            <div className={styles.chaseGrid}>
              <div><h3>Open blockers</h3>{openBlockers.length ? openBlockers.map((blocker) => <div className={styles.blocker} key={blocker.id}><strong>{blocker.summary}</strong><span>{blocker.code} · opened {formatDate(blocker.createdAt)} ET</span><button onClick={() => setResolved(true)} disabled={resolved}>{resolved ? "Marked resolved locally" : "Simulate resolution"}</button></div>) : <p className={styles.muted}>No open blockers recorded.</p>}</div>
              <div><h3>Contact attempts</h3>{chases.length ? <ol className={styles.chaseList}>{chases.map((item) => <li key={item}>{item}</li>)}</ol> : <p className={styles.muted}>No follow-ups recorded in this session.</p>}<button className={styles.textButton} onClick={() => setChases((items) => [...items, "Escalation routed to supervisor · simulated"])}>Escalate to supervisor →</button></div>
            </div>
          </section>

          {conflictOpen && (
            <section className={`${styles.panel} ${styles.conflict}`} role="alert">
              <div><p className={styles.kicker}>Version conflict · simulation</p><h2>A newer revision arrived while you were reviewing</h2><p>Your draft has not been applied. Compare the recorded revision before continuing.</p></div>
              <div className={styles.diffGrid}><div><span>Your draft</span><strong>Identity · revision 1</strong><small>Based on the earlier source reference</small></div><div><span>Current case</span><strong>Identity · revision 2</strong><small>Received Nov 2 at 8:30 AM ET</small></div></div>
              <div className={styles.buttonRow}><button className={styles.primaryButton} onClick={() => setConflictOpen(false)}>Reload current revision</button><button className={styles.secondaryButton} onClick={() => setConflictOpen(false)}>Discard draft</button></div>
            </section>
          )}

          <section className={styles.panel}>
            <div className={styles.rowBetween}><div><p className={styles.kicker}>Lineage</p><h2>Audit timeline</h2></div><span className={styles.muted}>{initialCase.audit.length || 1} recorded event{initialCase.audit.length === 1 ? "" : "s"}</span></div>
            <ol className={styles.timeline}>
              {initialCase.audit.length ? initialCase.audit.toReversed().map((event) => <li key={event.id}><span>{formatDate(event.at)} ET</span><strong>{event.summary}</strong><small>{event.actorId} · {event.type.replaceAll("_", " ")}</small></li>) : <li><span>{formatDate(initialCase.receivedAt)} ET</span><strong>Case received in the coordination desk</strong><small>Seed fixture · no source document stored</small></li>}
            </ol>
          </section>
        </div>

        <aside className={styles.contextColumn}>
          <section className={styles.sidePanel}><p className={styles.kicker}>Case facts</p><dl className={styles.facts}><div><dt>Decedent ref</dt><dd>{initialCase.decedent.externalRef}</dd></div><div><dt>Requester ref</dt><dd>{initialCase.informant.externalRef}</dd></div><div><dt>Case version</dt><dd>v{initialCase.version}</dd></div><div><dt>Received</dt><dd>{formatDate(initialCase.receivedAt)} ET</dd></div></dl></section>
          <section className={styles.sidePanel}><div className={styles.rowBetween}><p className={styles.kicker}>Evidence index</p><EvidenceCount count={allEvidence.length} /></div><ul className={styles.sourceList}>{allEvidence.map((item) => <li key={`${item.trackId}-${item.id}`}><span><strong>{trackLabels[item.trackId]}</strong><small>{item.externalRef} · r{item.revision}</small></span><ProvenanceChip kind={item.epistemicClass} /></li>)}</ul></section>
          <section className={styles.sidePanel}><p className={styles.kicker}>Release desk</p><h3>{releaseEligible ? "Inputs are ready to bind" : `${progress.total - progress.approved} tracks remain`}</h3><p className={styles.muted}>{releaseEligible ? "Review the exact snapshot before recording a local demo binding." : "Every track must be approved or waived and blockers resolved."}</p><button className={styles.primaryButton} onClick={() => setShowRelease(true)}>Review release inputs</button><Link className={styles.printLink} href={`/demo/case/${initialCase.id}/packet`}>Open printable packet ↗</Link></section>
        </aside>
      </div>

      {showRelease && (
        <div className={styles.modalBackdrop} role="presentation" onMouseDown={() => setShowRelease(false)}>
          <section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="release-title" onMouseDown={(event) => event.stopPropagation()}>
            <button className={styles.closeButton} onClick={() => setShowRelease(false)} aria-label="Close release review">×</button>
            <p className={styles.kicker}>Release input preview</p><h2 id="release-title">Confirm the covered inputs</h2>
            <p>This simulated action binds a change-detection fingerprint to the case data below. It is not a signature or a finding of legal sufficiency.</p>
            <dl className={styles.releaseFacts}><div><dt>Case</dt><dd>{initialCase.reference} · {initialCase.decedent.displayName}</dd></div><div><dt>Request</dt><dd>{initialCase.requestType.replaceAll("_", " ")} · {initialCase.jurisdiction}</dd></div><div><dt>Track decisions</dt><dd>{TRACK_IDS.map((id) => `${trackLabels[id]}: ${statusLabels[initialCase.tracks[id].status]}`).join(" · ")}</dd></div><div><dt>Evidence revisions</dt><dd>{allEvidence.length ? allEvidence.map((item) => `${item.externalRef}@r${item.revision}`).join(" · ") : "None"}</dd></div><div><dt>Open blocker IDs</dt><dd>{openBlockers.map((item) => item.id).join(", ") || "None"}</dd></div><div><dt>Fingerprint</dt><dd className={styles.hash}>{currentRelease?.fingerprint ?? `preview:${initialCase.id}:v${initialCase.version}:${allEvidence.length}`}</dd></div></dl>
            <label className={styles.checkRow}><input type="checkbox" checked={releaseAccepted} onChange={(event) => setReleaseAccepted(event.target.checked)} /> I reviewed the covered input categories and understand this demo does not issue an official document.</label>
            {bindingRecorded && <p className={styles.successMessage} role="status">Local simulation recorded. Reloading the fixture will reset this state.</p>}
            <div className={styles.buttonRow}><button className={styles.primaryButton} disabled={!releaseEligible || !releaseAccepted || bindingRecorded} onClick={() => setBindingRecorded(true)}>{bindingRecorded ? "Simulation recorded" : "Simulate binding"}</button><button className={styles.secondaryButton} onClick={() => setShowRelease(false)}>Close</button></div>
          </section>
        </div>
      )}

      <footer className={styles.footer}>Synthetic data only · Everstead coordinates workflow and does not replace EDRS or the system of record.</footer>
    </main>
  );
}
