"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  PERSONAS, TRACK_IDS, currentRelease, executeCommand, isReleaseReady, personaCan,
  releaseFingerprint, releaseSnapshot, requiredCapability, selectCaseNextAction,
  selectCaseProgress, selectLaneReason, type CaseFile, type Command,
  type ReleaseSnapshot, type TrackId,
} from "@everstead/domain-core";
import { useDemo } from "@/components/demo/DemoProvider";
import { EvidenceCard } from "../provenance/EvidenceCard";
import { EvidenceCount, ProvenanceChip } from "../provenance/ProvenanceChip";
import styles from "./case.module.css";

const trackLabels: Record<TrackId, string> = { intake: "Intake", identity: "Identity", authority: "Authority", record: "Record", fees: "Fees", clearances: "Clearances", release: "Release" };
const statusLabels = { not_started: "Not started", collecting: "Collecting", needs_action: "Needs action", ready_for_review: "Ready for review", in_review: "In review", approved: "Approved", waived: "Waived" };
const formatDate = (value: string) => new Date(value).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/New_York" });

function trackUnblocker(caseFile: CaseFile, id: TrackId) {
  const track = caseFile.tracks[id];
  if (["approved", "waived"].includes(track.status)) return "No action needed. This track satisfies readiness.";
  if (track.status === "needs_action") return "Route the recorded action to the requester, then review the new revision.";
  if (track.status === "ready_for_review") return "A review specialist must assess the referenced evidence.";
  if (track.status === "in_review") return "Complete the current review decision.";
  if (!track.evidence.length) return `Add a source reference for ${trackLabels[id].toLowerCase()}.`;
  return "Finish collection and submit this track for review.";
}

function snapshotDifferences(saved: ReleaseSnapshot, current: ReleaseSnapshot): string[] {
  const changes: string[] = [];
  if (JSON.stringify(saved.decedent) !== JSON.stringify(current.decedent)) changes.push("Decedent reference changed");
  if (saved.requestType !== current.requestType) changes.push(`Request type: ${saved.requestType} → ${current.requestType}`);
  if (saved.jurisdiction !== current.jurisdiction) changes.push(`Jurisdiction: ${saved.jurisdiction} → ${current.jurisdiction}`);
  for (const id of TRACK_IDS) {
    const before = saved.tracks.find((item) => item.id === id);
    const after = current.tracks.find((item) => item.id === id);
    if (before?.status !== after?.status) changes.push(`${trackLabels[id]} status: ${before?.status ?? "missing"} → ${after?.status ?? "missing"}`);
    if (JSON.stringify(before?.evidence) !== JSON.stringify(after?.evidence)) changes.push(`${trackLabels[id]} evidence references changed`);
  }
  if (JSON.stringify(saved.openBlockers) !== JSON.stringify(current.openBlockers)) changes.push("Open blocker set changed");
  return changes;
}

function SnapshotPanel({ title, snapshot, fingerprint }: { title: string; snapshot: ReleaseSnapshot; fingerprint: string }) {
  const evidence = snapshot.tracks.flatMap((track) => track.evidence.map((item) => ({ track: trackLabels[track.id], status: statusLabels[track.status], ...item })));
  return <section className={styles.snapshotPanel}><h3>{title}</h3><dl><div><dt>Fingerprint</dt><dd className={styles.hash}>{fingerprint}</dd></div><div><dt>Case inputs</dt><dd>{snapshot.decedent.displayName} · {snapshot.requestType.replaceAll("_", " ")} · {snapshot.jurisdiction}</dd></div><div><dt>Open blockers</dt><dd>{snapshot.openBlockers.map((item) => `${item.id}/${item.code}`).join(", ") || "None"}</dd></div></dl><table><caption>Covered evidence references</caption><thead><tr><th>Track</th><th>ID and reference</th><th>Revision</th><th>Source / class</th></tr></thead><tbody>{evidence.map((item) => <tr key={`${item.track}-${item.id}`}><td>{item.track}<br /><small>{item.status}</small></td><td>{item.id}<br /><small>{item.externalRef}</small></td><td>r{item.revision}</td><td>{item.source}<br /><small>{item.epistemicClass}</small></td></tr>)}{!evidence.length && <tr><td colSpan={4}>No evidence references covered.</td></tr>}</tbody></table></section>;
}

function RequesterView({ caseFile, allowed, now }: { caseFile: CaseFile; allowed: boolean; now: string }) {
  if (!allowed) return <div className={styles.accessMessage}><h1>Request details are limited</h1><p>The requester persona can open only its associated synthetic request.</p><Link href="/demo/">Return to case board</Link></div>;
  const progress = selectCaseProgress(caseFile);
  return <div className={styles.requesterView}><p className={styles.kicker}>Requester status · {caseFile.reference}</p><h1>{caseFile.requestType.replaceAll("_", " ")}</h1><p>{progress.approved} of {progress.total} workflow tracks are complete. {selectCaseNextAction(caseFile, now)}</p><div className={styles.unblocker}><span>Recorded action</span><strong>{TRACK_IDS.some((id) => caseFile.tracks[id].status === "needs_action") ? "The desk has recorded an action item. Contact the desk through your existing channel." : "No requester action is recorded."}</strong></div><p className={styles.boundaryCopy}>Source references, internal notes, and release controls are visible only to desk personas.</p></div>;
}

export function CaseWorkspace({ initialCase }: { initialCase: CaseFile }) {
  const { cases, now, persona, personaLabel, runCommand } = useDemo();
  const caseFile = cases.find((item) => item.id === initialCase.id) ?? initialCase;
  const [activeTrack, setActiveTrack] = useState<TrackId>(() => TRACK_IDS.find((id) => !["approved", "waived"].includes(initialCase.tracks[id].status)) ?? "release");
  const [showRelease, setShowRelease] = useState(false);
  const [releaseAccepted, setReleaseAccepted] = useState(false);
  const [issueAccepted, setIssueAccepted] = useState(false);
  const [actionMessage, setActionMessage] = useState("");
  const releaseButtonRef = useRef<HTMLButtonElement>(null);
  const modalCloseRef = useRef<HTMLButtonElement>(null);
  const actionMessageRef = useRef<HTMLDivElement>(null);
  const progress = selectCaseProgress(caseFile);
  const lane = selectLaneReason(caseFile, now);
  const track = caseFile.tracks[activeTrack];
  const openBlockers = caseFile.blockers.filter((blocker) => !blocker.resolvedAt);
  const activeRelease = currentRelease(caseFile);
  const currentSnapshot = releaseSnapshot(caseFile);
  const currentFingerprint = releaseFingerprint(caseFile);
  const allEvidence = useMemo(() => TRACK_IDS.flatMap((id) => caseFile.tracks[id].evidence.map((item) => ({ ...item, trackId: id }))), [caseFile]);
  const bindCommand = { type: "bind_release", caseId: caseFile.id, releaseId: `REL-${caseFile.reference.slice(3)}-V${caseFile.version + 1}`, actorId: `demo-${persona.replaceAll("_", "-")}`, actorPersona: persona, at: now, expectedVersion: caseFile.version } satisfies Command;
  const bindPreview = executeCommand(caseFile, bindCommand);
  const canBind = personaCan(persona, requiredCapability(bindCommand)) && bindPreview.ok;
  const issueCommand = { type: "issue_release", caseId: caseFile.id, actorId: `demo-${persona.replaceAll("_", "-")}`, actorPersona: persona, at: now, expectedVersion: caseFile.version } satisfies Command;
  const issuePreview = executeCommand(caseFile, issueCommand);
  const canIssue = personaCan(persona, requiredCapability(issueCommand)) && issuePreview.ok;
  const canReadAudit = personaCan(persona, "audit:read");
  const staleChanges = activeRelease ? snapshotDifferences(activeRelease.snapshot, currentSnapshot) : [];
  const releaseDeskHeading = caseFile.archivedAt
    ? "Archived · read only"
    : activeRelease && activeRelease.status !== "invalidated"
      ? `Release already ${activeRelease.status}`
      : openBlockers.length
        ? `${openBlockers.length} blocker${openBlockers.length === 1 ? "" : "s"} must be resolved`
        : isReleaseReady(caseFile)
          ? "Inputs are ready to bind"
          : `${progress.total - progress.approved} tracks remain`;

  useEffect(() => {
    if (!showRelease) return;
    modalCloseRef.current?.focus();
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setShowRelease(false); releaseButtonRef.current?.focus(); return; }
      if (event.key !== "Tab") return;
      const dialog = document.querySelector<HTMLElement>('[role="dialog"][aria-modal="true"]');
      if (!dialog) return;
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), a[href]'));
      const first = focusable.at(0);
      const last = focusable.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [showRelease]);

  useEffect(() => {
    setIssueAccepted(false);
    setReleaseAccepted(false);
  }, [persona, activeRelease?.id, caseFile.version]);

  if (persona === "requester") return <RequesterView caseFile={caseFile} allowed={caseFile.id === "case-001"} now={now} />;

  function resolveBlocker(blockerId: string) {
    const command: Command = { type: "resolve_blocker", blockerId, caseId: caseFile.id, actorId: `demo-${persona.replaceAll("_", "-")}`, actorPersona: persona, at: now, expectedVersion: caseFile.version };
    const result = runCommand(command);
    setActionMessage(result.ok ? `Blocker ${blockerId} resolved and added to the audit timeline.` : result.message);
  }

  function bindRelease() {
    const result = runCommand(bindCommand);
    setActionMessage(result.ok ? `Release ${bindCommand.releaseId} bound to fingerprint ${currentFingerprint}.` : result.message);
    if (result.ok) { setReleaseAccepted(false); setShowRelease(false); releaseButtonRef.current?.focus(); }
  }

  function issueRelease() {
    const releaseId = activeRelease?.id;
    const result = runCommand(issueCommand);
    setActionMessage(result.ok ? `Release ${releaseId} issued against the current bound fingerprint.` : result.message);
    if (result.ok) setIssueAccepted(false);
    requestAnimationFrame(() => actionMessageRef.current?.focus());
  }

  return <div className={styles.page}>
    <div className={styles.breadcrumb}><Link href="/demo/">Case board</Link><span aria-hidden="true">/</span><span>{caseFile.reference}</span></div>
    <section className={styles.caseHeader} aria-labelledby="case-title"><div><div className={styles.headerMeta}><span>{caseFile.reference}</span><span>{caseFile.jurisdiction}</span><span className={styles[caseFile.priority]}>{caseFile.priority}</span></div><h1 id="case-title">{caseFile.decedent.displayName}</h1><p>{caseFile.requestType.replaceAll("_", " ")} · requested by {caseFile.informant.displayName} ({caseFile.informant.relationship})</p></div><div className={styles.dueBox}><span>Due</span><strong>{formatDate(caseFile.dueAt)} ET</strong><small>Owner · {caseFile.ownerId ?? "Unassigned"}</small></div></section>
    {caseFile.archivedAt && <div className={styles.notice}>Archived {formatDate(caseFile.archivedAt)} ET. Domain commands are disabled because this case is read-only.</div>}
    {activeRelease?.status === "invalidated" && <div className={styles.alert} role="status"><strong>Release inputs changed.</strong> {activeRelease.invalidationReason}<ul>{staleChanges.map((change) => <li key={change}>{change}</li>)}</ul></div>}
    {actionMessage && <div ref={actionMessageRef} className={styles.actionMessage} role="status" tabIndex={-1}>{actionMessage}</div>}
    <section className={styles.nextAction} aria-label="Next action"><div><p className={styles.kicker}>Next best action</p><h2>{caseFile.archivedAt ? "No action · case archived" : selectCaseNextAction(caseFile, now)}</h2><p>{caseFile.archivedAt ? "Archived cases are retained as read-only history." : lane.summary}</p></div><div className={styles.progressSummary}><strong>{progress.approved}/{progress.total}</strong><span>tracks satisfied</span></div></section>
    <div className={styles.workspace}>
      <aside className={styles.trackRail} aria-label="Case tracks"><p className={styles.kicker}>Seven-track checklist</p>{TRACK_IDS.map((id, index) => { const item = caseFile.tracks[id]; return <button key={id} className={`${styles.trackButton} ${activeTrack === id ? styles.activeTrack : ""}`} onClick={() => setActiveTrack(id)} aria-pressed={activeTrack === id}><span className={styles.trackIndex}>{index + 1}</span><span><strong>{trackLabels[id]}</strong><small>{statusLabels[item.status]}</small></span><EvidenceCount count={item.evidence.length} /></button>; })}</aside>
      <section className={styles.mobileAccordion} aria-label="Case tracks"><p className={styles.kicker}>Seven-track checklist</p>{TRACK_IDS.map((id, index) => { const item = caseFile.tracks[id]; return <details key={id} open={id === activeTrack} onToggle={(event) => event.currentTarget.open && setActiveTrack(id)}><summary><span>{index + 1}. {trackLabels[id]}</span><span>{statusLabels[item.status]} · {item.evidence.length}</span></summary><div><div className={styles.unblocker}><span>What unblocks this</span><strong>{trackUnblocker(caseFile, id)}</strong></div>{item.evidence.length ? item.evidence.map((evidence) => <EvidenceCard key={evidence.id} evidence={evidence} />) : <p className={styles.muted}>No evidence references recorded.</p>}</div></details>; })}</section>
      <div className={styles.mainColumn}>
        <section className={styles.panel}><div className={styles.rowBetween}><div><p className={styles.kicker}>Track {TRACK_IDS.indexOf(activeTrack) + 1} of 7</p><h2>{trackLabels[activeTrack]}</h2></div><span className={`${styles.status} ${styles[track.status]}`}>{statusLabels[track.status]}</span></div><div className={styles.unblocker}><span>What unblocks this</span><strong>{trackUnblocker(caseFile, activeTrack)}</strong></div><div className={styles.evidenceHeading}><h3>Evidence & source review</h3><span>{track.evidence.length} reference{track.evidence.length === 1 ? "" : "s"}</span></div>{track.evidence.length ? <div className={styles.evidenceGrid}>{track.evidence.map((item) => <EvidenceCard key={item.id} evidence={item} />)}</div> : <div className={styles.emptyState}><strong>No evidence references yet</strong><p>Add a reference from a source system or recorded submission. Source files are intentionally absent from this demo.</p></div>}</section>
        <section className={styles.panel}><p className={styles.kicker}>Coordination</p><h2>Blockers</h2>{openBlockers.length ? openBlockers.map((blocker) => { const command: Command = { type: "resolve_blocker", blockerId: blocker.id, caseId: caseFile.id, actorId: "capability-check", actorPersona: persona, at: now, expectedVersion: caseFile.version }; const allowed = !caseFile.archivedAt && personaCan(persona, requiredCapability(command)); return <div className={styles.blocker} key={blocker.id}><strong>{blocker.summary}</strong><span>{blocker.code} · opened {formatDate(blocker.createdAt)} ET</span><button onClick={() => resolveBlocker(blocker.id)} disabled={!allowed}>{allowed ? "Resolve blocker" : `Requires blocker management · ${personaLabel}`}</button></div>; }) : <p className={styles.muted}>No open blockers recorded.</p>}<p className={styles.boundaryCopy}>Contact attempts and escalations are not present in the domain fixture, so this view does not invent them.</p></section>
        <section className={styles.panel}>
          <div className={styles.rowBetween}><div><p className={styles.kicker}>Lineage</p><h2>Audit timeline</h2></div>{canReadAudit && <span className={styles.muted}>{caseFile.audit.length} recorded event{caseFile.audit.length === 1 ? "" : "s"}</span>}</div>
          {!canReadAudit ? <div className={styles.emptyState}><strong>Audit history requires audit access</strong><p>{personaLabel} can view workflow state but not the command-level audit timeline.</p></div> : caseFile.audit.length ? <ol className={styles.timeline}>{caseFile.audit.toReversed().map((event) => <li key={event.id}><span>{formatDate(event.at)} ET</span><strong>{event.summary}</strong><small>{event.actorId} · {event.type.replaceAll("_", " ")}</small></li>)}</ol> : <div className={styles.emptyState}><strong>No audit events recorded</strong><p>The deterministic seed contains no command events for this case.</p></div>}
        </section>
      </div>
      <aside className={styles.contextColumn}>
        <section className={styles.sidePanel}><p className={styles.kicker}>Case facts</p><dl className={styles.facts}><div><dt>Decedent ref</dt><dd>{caseFile.decedent.externalRef}</dd></div><div><dt>Requester ref</dt><dd>{caseFile.informant.externalRef}</dd></div><div><dt>Case version</dt><dd>v{caseFile.version}</dd></div><div><dt>Received</dt><dd>{formatDate(caseFile.receivedAt)} ET</dd></div></dl></section>
        <section className={styles.sidePanel}><div className={styles.rowBetween}><p className={styles.kicker}>Evidence index</p><EvidenceCount count={allEvidence.length} /></div><ul className={styles.sourceList}>{allEvidence.map((item) => <li key={`${item.trackId}-${item.id}`}><span><strong>{trackLabels[item.trackId]}</strong><small>{item.externalRef} · r{item.revision}</small></span><ProvenanceChip kind={item.epistemicClass} /></li>)}</ul></section>
        <section className={styles.sidePanel}>
          <p className={styles.kicker}>Release desk</p><h3>{releaseDeskHeading}</h3>
          <p className={styles.muted}>{activeRelease ? `Latest attempt ${activeRelease.id} is ${activeRelease.status}.` : "No release attempt is recorded."}</p>
          <button ref={releaseButtonRef} className={styles.primaryButton} onClick={() => setShowRelease(true)}>Review release inputs</button>
          {activeRelease?.status === "bound" && <fieldset className={styles.issuePanel}>
            <legend>Issue bound release</legend>
            <label className={styles.checkRow}><input type="checkbox" checked={issueAccepted} onChange={(event) => setIssueAccepted(event.target.checked)} disabled={!canIssue} aria-describedby={!canIssue ? `issue-reason-${caseFile.id}` : undefined} /> I confirm the saved fingerprint matches the current eligible case and want to record issuance.</label>
            {!issuePreview.ok && <p className={styles.validationMessage} id={`issue-reason-${caseFile.id}`}>{personaCan(persona, requiredCapability(issueCommand)) ? issuePreview.message : `${personaLabel} does not have release issuance capability.`}</p>}
            <button className={styles.primaryButton} disabled={!canIssue || !issueAccepted} onClick={issueRelease}>Issue release</button>
          </fieldset>}
          <Link className={styles.printLink} href={`/demo/case/${caseFile.id}/packet`}>Open printable packet ↗</Link>
        </section>
      </aside>
    </div>
    {showRelease && <div className={styles.modalBackdrop} role="presentation" onMouseDown={() => { setShowRelease(false); releaseButtonRef.current?.focus(); }}><section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="release-title" onMouseDown={(event) => event.stopPropagation()}><button ref={modalCloseRef} className={styles.closeButton} onClick={() => { setShowRelease(false); releaseButtonRef.current?.focus(); }} aria-label="Close release review">×</button><p className={styles.kicker}>Release input review</p><h2 id="release-title">Saved snapshot and current inputs</h2><p>The fingerprint detects changes; it is not a cryptographic signature or finding of legal sufficiency.</p><div className={styles.snapshotGrid}>{activeRelease ? <SnapshotPanel title={`Saved · ${activeRelease.id} (${activeRelease.status})`} snapshot={activeRelease.snapshot} fingerprint={activeRelease.fingerprint} /> : <div className={styles.emptyState}><strong>No saved release snapshot</strong><p>A successful bind creates the first immutable attempt.</p></div>}<SnapshotPanel title="Current release inputs" snapshot={currentSnapshot} fingerprint={currentFingerprint} /></div>{activeRelease && <div className={styles.diffBox}><strong>Derived comparison</strong>{staleChanges.length ? <ul>{staleChanges.map((change) => <li key={change}>{change}</li>)}</ul> : <p>Saved and current structured inputs match.</p>}</div>}<label className={styles.checkRow}><input type="checkbox" checked={releaseAccepted} onChange={(event) => setReleaseAccepted(event.target.checked)} disabled={!canBind} /> I reviewed the covered input categories and understand this demo does not issue an official document.</label>{!bindPreview.ok && <p className={styles.validationMessage}>{bindPreview.message}</p>}{bindPreview.ok && !personaCan(persona, requiredCapability(bindCommand)) && <p className={styles.validationMessage}>{PERSONAS[persona].label} does not have release binding capability.</p>}<div className={styles.buttonRow}><button className={styles.primaryButton} disabled={!canBind || !releaseAccepted} onClick={bindRelease}>Bind release snapshot</button><button className={styles.secondaryButton} onClick={() => { setShowRelease(false); releaseButtonRef.current?.focus(); }}>Close</button></div></section></div>}
  </div>;
}
