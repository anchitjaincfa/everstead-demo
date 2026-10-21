"use client";

import { useState } from "react";
import Link from "next/link";
import {
  TRACK_IDS,
  currentRelease,
  isReleaseReady,
  releaseIsCurrent,
  selectCasesForPersona,
  selectLaneReason,
  type CaseFile,
  type TrackId,
} from "@everstead/domain-core";
import { useDemo } from "@/components/demo/DemoProvider";
import styles from "./Secondary.module.css";

type View = "current" | "invalidated";
const trackLabels: Record<TrackId, string> = {
  intake: "Intake",
  identity: "Identity",
  authority: "Authority",
  record: "Record",
  fees: "Fees",
  clearances: "Clearances",
  release: "Release",
};

function latestRevision(caseFile: CaseFile, trackId: TrackId): number | undefined {
  const revisions = caseFile.tracks[trackId].evidence.map((item) => item.revision);
  return revisions.length ? Math.max(...revisions) : undefined;
}

function boundRevision(caseFile: CaseFile, trackId: TrackId): number | undefined {
  const snapshot = currentRelease(caseFile)?.snapshot.tracks.find((track) => track.id === trackId);
  const revisions = snapshot?.evidence.map((item) => item.revision) ?? [];
  return revisions.length ? Math.max(...revisions) : undefined;
}

export function RetortCheck() {
  const { cases, now, persona, personaLabel } = useDemo();
  const [requestedView, setRequestedView] = useState<View>("current");

  if (persona === "requester") {
    return <section className={styles.workbench} aria-labelledby="retort-access-title"><div className={styles.workbenchHead}><div><h2 id="retort-access-title">Final check unavailable</h2><p>{personaLabel} access</p></div><span className={`${styles.pill} ${styles.pillWarn}`}>Desk-only view</span></div><p className={styles.notice}>The requester persona cannot view release candidates, evidence revisions, fingerprints, or other cases. Open the case board to view the associated synthetic request status.</p><div className={styles.actions}><Link className={styles.secondary} href="/demo">Return to request status</Link></div></section>;
  }

  const personaCases = selectCasesForPersona(cases, persona, "demo-coordinator");
  const currentCase = personaCases.find((item) => {
    const release = currentRelease(item);
    return Boolean(release && isReleaseReady(item) && releaseIsCurrent(item, release));
  });
  const invalidatedCase = personaCases.find((item) => !item.archivedAt && currentRelease(item)?.status === "invalidated");
  const available = [
    ...(currentCase ? [{ view: "current" as const, caseFile: currentCase }] : []),
    ...(invalidatedCase ? [{ view: "invalidated" as const, caseFile: invalidatedCase }] : []),
  ];
  const selected = available.find((item) => item.view === requestedView) ?? available[0];

  if (!selected) {
    return <section className={styles.workbench} aria-labelledby="retort-empty-title"><div className={styles.workbenchHead}><div><h2 id="retort-empty-title">No release state to inspect</h2><p>{personaLabel} · active demo workspace</p></div><span className={`${styles.pill} ${styles.pillWarn}`}>No candidate</span></div><p className={styles.notice}>The cases visible to this persona have no release that is both current and release-ready, and no latest release with an invalidated status. Update a synthetic case or reset the demo to restore an example.</p><div className={styles.actions}><Link className={styles.secondary} href="/demo">Open case board</Link></div></section>;
  }

  const { view, caseFile } = selected;
  const release = currentRelease(caseFile);
  const ready = isReleaseReady(caseFile);
  const current = releaseIsCurrent(caseFile, release);
  const laneReason = selectLaneReason(caseFile, now);
  const passed = ready && current;
  const invalidated = release?.status === "invalidated";
  const label = passed ? "Check passed — matches bound inputs" : invalidated ? "Check blocked — release invalidated" : "Check blocked — release is not current";
  const detail = passed
    ? `${release?.id} is ${release?.status}; the domain selector confirms that its fingerprint matches current inputs. This check does not create a new release.`
    : `${release?.id} remains in history with status “${release?.status}.” ${laneReason.summary} ${laneReason.nextAction}`;

  return <div className={styles.workbench}>
    <div className={styles.workbenchHead}><div><h2>{caseFile.reference} · final check</h2><p>{caseFile.jurisdiction} · active synthetic case · no release will be created</p></div><span className={`${styles.pill} ${passed ? "" : styles.pillDanger}`}>{label}</span></div>
    <div className={styles.tabs} role="group" aria-label="Choose release-state explanation">
      {available.map(({ view: option }) => <button aria-pressed={view === option} className={`${styles.tab} ${view === option ? styles.tabActive : ""}`} onClick={() => setRequestedView(option)} key={option} type="button">{option === "current" ? "Current release" : "Invalidated release"}</button>)}
    </div>
    <p className={styles.notice} aria-live="polite" aria-atomic="true"><strong>{label}.</strong> {detail}</p>
    <div className={styles.checkList}>
        {TRACK_IDS.map((trackId) => {
          const track = caseFile.tracks[trackId];
          const latest = latestRevision(caseFile, trackId);
          const bound = boundRevision(caseFile, trackId);
          const boundStatus = release?.snapshot.tracks.find((item) => item.id === trackId)?.status;
          const changed = Boolean(release && (track.status !== boundStatus || latest !== bound));
          const tone = changed ? "danger" : "ok";
          const note = changed
            ? `${track.status.replaceAll("_", " ")} · current revision ${latest ?? "none"}; bound revision ${bound ?? "none"}`
            : `${track.status.replaceAll("_", " ")} · recorded source revision ${latest ?? "none"}`;
          return <div className={styles.checkRow} key={trackId}><span className={`${styles.checkIcon} ${tone === "danger" ? styles.checkIconDanger : ""}`} aria-hidden="true">{tone === "ok" ? "✓" : "!"}</span><div><strong>{trackLabels[trackId]}</strong><small>{note}</small></div><span className={styles.pill}>{changed ? "Changed since binding" : "Matches binding"}</span></div>;
        })}
        <div className={styles.checkRow}><span className={`${styles.checkIcon} ${current ? "" : styles.checkIconDanger}`} aria-hidden="true">{current ? "✓" : "!"}</span><div><strong>Release binding</strong><small>{release?.id} · domain status {release?.status} · fingerprint {release?.fingerprint}</small></div><span className={styles.pill}>{current ? "Current" : "Not current"}</span></div>
    </div>
  </div>;
}
