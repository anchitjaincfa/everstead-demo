import { TRACK_IDS, type CaseFile, type ReleaseBinding, type ReleaseSnapshot, type TrackStatus } from "./types";

export const APPROVED_TRACK_STATUSES: readonly TrackStatus[] = ["approved", "waived"];

export function hasOpenBlockers(caseFile: CaseFile): boolean {
  return caseFile.blockers.some((blocker) => !blocker.resolvedAt);
}

export function isReleaseReady(caseFile: CaseFile): boolean {
  return !caseFile.archivedAt && !hasOpenBlockers(caseFile) && TRACK_IDS.every((id) => APPROVED_TRACK_STATUSES.includes(caseFile.tracks[id].status));
}

export function currentRelease(caseFile: CaseFile): ReleaseBinding | undefined {
  return caseFile.releases.at(-1);
}

export function compareTimestamps(left: string, right: string): number {
  const leftTime = Date.parse(left);
  const rightTime = Date.parse(right);
  if (!Number.isFinite(leftTime) || !Number.isFinite(rightTime)) throw new Error("Timestamps must be valid ISO-8601 values.");
  return leftTime - rightTime;
}

export function isValidTimestamp(value: string): boolean {
  return Number.isFinite(Date.parse(value));
}

export function releaseSnapshot(caseFile: CaseFile): ReleaseSnapshot {
  return {
    caseId: caseFile.id,
    decedent: { ...caseFile.decedent },
    requestType: caseFile.requestType,
    jurisdiction: caseFile.jurisdiction,
    tracks: TRACK_IDS.map((id) => ({
      id,
      status: caseFile.tracks[id].status,
      evidence: [...caseFile.tracks[id].evidence]
        .sort((a, b) => a.id.localeCompare(b.id))
        .map(({ id: evidenceId, externalRef, revision, source, epistemicClass }) => ({ id: evidenceId, externalRef, revision, source, epistemicClass })),
    })),
    openBlockers: caseFile.blockers.filter((item) => !item.resolvedAt).map(({ id, code }) => ({ id, code })).sort((a, b) => a.id.localeCompare(b.id)),
  };
}

/** Stable FNV-1a identifier for change detection; it is not a security primitive. */
export function releaseFingerprint(caseFile: CaseFile): string {
  let hash = 0x811c9dc5;
  for (const character of JSON.stringify(releaseSnapshot(caseFile))) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 0x01000193);
  }
  return `evr-${(hash >>> 0).toString(16).padStart(8, "0")}`;
}

export function releaseIsCurrent(caseFile: CaseFile, release: ReleaseBinding | undefined = currentRelease(caseFile)): boolean {
  return Boolean(release && release.status !== "invalidated" && release.fingerprint === releaseFingerprint(caseFile));
}
