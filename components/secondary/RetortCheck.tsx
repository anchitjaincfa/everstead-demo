"use client";

import { useState } from "react";
import {
  TRACK_IDS,
  currentRelease,
  isReleaseReady,
  releaseIsCurrent,
  selectLaneReason,
  type CaseFile,
  type TrackId,
} from "@everstead/domain-core";
import styles from "./Secondary.module.css";

type View = "pass" | "stale" | "revoked";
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

export function RetortCheck({ passedCase, invalidatedCase, now }: { passedCase: CaseFile; invalidatedCase: CaseFile; now: string }) {
  const [view, setView] = useState<View>("pass");
  const caseFile = view === "pass" ? passedCase : invalidatedCase;
  const release = currentRelease(caseFile);
  const ready = isReleaseReady(caseFile);
  const current = releaseIsCurrent(caseFile, release);
  const laneReason = selectLaneReason(caseFile, now);
  const label = view === "pass" && ready && current
    ? "Check passed — matches bound inputs"
    : view === "stale"
      ? "Check blocked — changed input needs review"
      : "Prior release revoked — bound inputs changed";
  const detail = view === "pass"
    ? `${release?.id} is ${release?.status} and its recorded fingerprint matches all current inputs. This check does not create a new release.`
    : view === "stale"
      ? `${caseFile.reference} is not release-ready: ${laneReason.summary} ${laneReason.nextAction}`
      : `${release?.id} remains in history with domain status “${release?.status}.” It must not be treated as current.`;

  return <div className={styles.workbench}>
    <div className={styles.workbenchHead}><div><h2>{caseFile.reference} · final check</h2><p>{caseFile.jurisdiction} · fictional seed case · no release will be created</p></div><span className={`${styles.pill} ${view === "stale" ? styles.pillWarn : view === "revoked" ? styles.pillDanger : ""}`}>{label}</span></div>
    <div className={styles.tabs} role="group" aria-label="Choose release-state explanation">
      {(["pass", "stale", "revoked"] as View[]).map((option) => <button aria-pressed={view === option} className={`${styles.tab} ${view === option ? styles.tabActive : ""}`} onClick={() => setView(option)} key={option} type="button">{option === "pass" ? "Current release" : option === "stale" ? "Changed source" : "Revoked release"}</button>)}
    </div>
    <div aria-live="polite" aria-atomic="true">
      <p className={styles.notice}>{detail}</p>
      <div className={styles.checkList}>
        {TRACK_IDS.map((trackId) => {
          const track = caseFile.tracks[trackId];
          const latest = latestRevision(caseFile, trackId);
          const bound = boundRevision(caseFile, trackId);
          const boundStatus = release?.snapshot.tracks.find((item) => item.id === trackId)?.status;
          const changed = Boolean(release && (track.status !== boundStatus || latest !== bound));
          const tone = changed ? (view === "revoked" ? "danger" : "warn") : "ok";
          const note = changed
            ? `${track.status.replaceAll("_", " ")} · current revision ${latest ?? "none"}; bound revision ${bound ?? "none"}`
            : `${track.status.replaceAll("_", " ")} · recorded source revision ${latest ?? "none"}`;
          return <div className={styles.checkRow} key={trackId}><span className={`${styles.checkIcon} ${tone === "warn" ? styles.checkIconWarn : tone === "danger" ? styles.checkIconDanger : ""}`} aria-hidden="true">{tone === "ok" ? "✓" : "!"}</span><div><strong>{trackLabels[trackId]}</strong><small>{note}</small></div><span className={styles.pill}>{changed ? (view === "revoked" ? "Invalidated" : "Review needed") : "Matches binding"}</span></div>;
        })}
        <div className={styles.checkRow}><span className={`${styles.checkIcon} ${current ? "" : styles.checkIconDanger}`} aria-hidden="true">{current ? "✓" : "!"}</span><div><strong>Release binding</strong><small>{release?.id} · domain status {release?.status} · fingerprint {release?.fingerprint}</small></div><span className={styles.pill}>{current ? "Current" : "Not current"}</span></div>
      </div>
    </div>
  </div>;
}
