import { TRACK_IDS, type CaseFile, type ReleaseBinding, type TrackStatus } from "./types";

export const APPROVED_TRACK_STATUSES: readonly TrackStatus[] = ["approved", "waived"];

export function hasOpenBlockers(caseFile: CaseFile): boolean {
  return caseFile.blockers.some((blocker) => !blocker.resolvedAt);
}

export function isReleaseReady(caseFile: CaseFile): boolean {
  return !caseFile.archivedAt && !hasOpenBlockers(caseFile) && TRACK_IDS.every((id) => APPROVED_TRACK_STATUSES.includes(caseFile.tracks[id].status));
}

function canonicalSnapshot(caseFile: CaseFile): string {
  return JSON.stringify({
    caseId: caseFile.id,
    subject: caseFile.subject,
    requestType: caseFile.requestType,
    jurisdiction: caseFile.jurisdiction,
    tracks: TRACK_IDS.map((id) => ({
      id,
      status: caseFile.tracks[id].status,
      evidence: [...caseFile.tracks[id].evidence]
        .sort((a, b) => a.id.localeCompare(b.id))
        .map(({ id: evidenceId, revision, source }) => ({ id: evidenceId, revision, source })),
    })),
    openBlockers: caseFile.blockers.filter((item) => !item.resolvedAt).map(({ id, code }) => ({ id, code })).sort((a, b) => a.id.localeCompare(b.id)),
  });
}

/** Stable FNV-1a identifier for change detection; it is not a security primitive. */
export function releaseFingerprint(caseFile: CaseFile): string {
  let hash = 0x811c9dc5;
  for (const character of canonicalSnapshot(caseFile)) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 0x01000193);
  }
  return `evr-${(hash >>> 0).toString(16).padStart(8, "0")}`;
}

export function releaseIsCurrent(caseFile: CaseFile, release: ReleaseBinding | undefined = caseFile.release): boolean {
  return Boolean(release && release.status !== "invalidated" && release.fingerprint === releaseFingerprint(caseFile));
}
