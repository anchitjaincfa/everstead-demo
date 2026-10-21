import { APPROVED_TRACK_STATUSES, compareTimestamps, currentRelease, hasOpenBlockers, isReleaseReady, releaseIsCurrent } from "./rules";
import { TRACK_IDS, type BoardLane, type BoardModel, type CaseFile, type PersonaId } from "./types";

export const BOARD_ORDER: readonly BoardLane[] = ["blocked", "attention", "review", "ready", "released"];
export const BOARD_LABELS: Readonly<Record<BoardLane, string>> = {
  blocked: "Blocked",
  attention: "Needs attention",
  review: "In review",
  ready: "Ready to release",
  released: "Released",
};

/** Highest matching rule wins. Keep this precedence stable for predictable operations. */
export function selectBoardLane(caseFile: CaseFile, now: string): BoardLane {
  const release = currentRelease(caseFile);
  if (release?.status === "invalidated" || (release && !releaseIsCurrent(caseFile)) || hasOpenBlockers(caseFile)) return "blocked";
  if (release?.status === "issued" && releaseIsCurrent(caseFile)) return "released";
  if (isReleaseReady(caseFile)) return "ready";
  if (compareTimestamps(caseFile.dueAt, now) < 0 || TRACK_IDS.some((id) => caseFile.tracks[id].status === "needs_action")) return "attention";
  if (TRACK_IDS.some((id) => ["ready_for_review", "in_review"].includes(caseFile.tracks[id].status))) return "review";
  return "attention";
}

export function selectBoard(caseFiles: readonly CaseFile[], now: string): BoardModel {
  const lanes: Record<BoardLane, CaseFile[]> = { blocked: [], attention: [], review: [], ready: [], released: [] };
  caseFiles.filter((item) => !item.archivedAt).forEach((item) => lanes[selectBoardLane(item, now)].push(item));
  for (const lane of BOARD_ORDER) {
    lanes[lane].sort((a, b) => Number(b.priority === "expedited") - Number(a.priority === "expedited") || compareTimestamps(a.dueAt, b.dueAt) || a.reference.localeCompare(b.reference));
  }
  return { ...lanes, order: BOARD_ORDER, labels: BOARD_LABELS };
}

export function selectCaseProgress(caseFile: CaseFile): { approved: number; total: number; percent: number } {
  const approved = TRACK_IDS.filter((id) => APPROVED_TRACK_STATUSES.includes(caseFile.tracks[id].status)).length;
  return { approved, total: TRACK_IDS.length, percent: Math.round((approved / TRACK_IDS.length) * 100) };
}

export function selectCasesForPersona(caseFiles: readonly CaseFile[], persona: PersonaId, actorId?: string): readonly CaseFile[] {
  if (persona === "requester") return caseFiles.filter((item) => item.informant.externalRef === actorId);
  if (persona === "intake_coordinator" && actorId) return caseFiles.filter((item) => !item.ownerId || item.ownerId === actorId);
  return caseFiles;
}
