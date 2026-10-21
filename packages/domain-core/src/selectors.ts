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

export type LaneReasonCode =
  | "OPEN_BLOCKER"
  | "RELEASE_INPUTS_CHANGED"
  | "RELEASE_REBIND_REQUIRED"
  | "RELEASE_CURRENT"
  | "RELEASE_BOUND_AWAITING_ISSUE"
  | "RELEASE_READY"
  | "OVERDUE"
  | "REQUESTER_ACTION"
  | "REVIEW_QUEUE"
  | "INCOMPLETE";

export interface LaneReason {
  lane: BoardLane;
  code: LaneReasonCode;
  summary: string;
  nextAction: string;
}

/** Highest matching rule wins. The reason is safe to render directly in the operations UI. */
export function selectLaneReason(caseFile: CaseFile, now: string): LaneReason {
  const release = currentRelease(caseFile);
  const ready = isReleaseReady(caseFile);
  if (hasOpenBlockers(caseFile)) return { lane: "blocked", code: "OPEN_BLOCKER", summary: "An unresolved blocker prevents release.", nextAction: "Resolve the open blocker." };
  if (release?.status === "issued" && releaseIsCurrent(caseFile)) return { lane: "released", code: "RELEASE_CURRENT", summary: "The issued release matches current inputs.", nextAction: "No release action is required." };
  if (ready && release?.status === "invalidated") return { lane: "ready", code: "RELEASE_REBIND_REQUIRED", summary: "Renewed review is complete; the invalidated attempt remains in history.", nextAction: "Bind a new release attempt." };
  if (ready && release?.status === "bound" && releaseIsCurrent(caseFile)) return { lane: "ready", code: "RELEASE_BOUND_AWAITING_ISSUE", summary: "The current release snapshot is bound.", nextAction: "Review the bound snapshot and issue the release." };
  if (ready) return { lane: "ready", code: "RELEASE_READY", summary: "All tracks are approved or waived and no blockers are open.", nextAction: "Bind a release snapshot." };
  if (release?.status === "invalidated" || (release && !releaseIsCurrent(caseFile))) return { lane: "blocked", code: "RELEASE_INPUTS_CHANGED", summary: "Release inputs changed after binding.", nextAction: "Complete renewed review for the changed track." };
  if (compareTimestamps(caseFile.dueAt, now) < 0) return { lane: "attention", code: "OVERDUE", summary: "The case is past its due time.", nextAction: "Review the case and update the next responsible step." };
  if (TRACK_IDS.some((id) => caseFile.tracks[id].status === "needs_action")) return { lane: "attention", code: "REQUESTER_ACTION", summary: "A track records an outstanding action.", nextAction: "Resolve or route the recorded action." };
  if (TRACK_IDS.some((id) => ["ready_for_review", "in_review"].includes(caseFile.tracks[id].status))) return { lane: "review", code: "REVIEW_QUEUE", summary: "At least one track is ready for or undergoing review.", nextAction: "Complete the pending track review." };
  return { lane: "attention", code: "INCOMPLETE", summary: "The case has incomplete tracks.", nextAction: "Continue collecting the next required evidence." };
}

export function selectBoardLane(caseFile: CaseFile, now: string): BoardLane {
  return selectLaneReason(caseFile, now).lane;
}

export function selectCaseNextAction(caseFile: CaseFile, now: string): string {
  return selectLaneReason(caseFile, now).nextAction;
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
