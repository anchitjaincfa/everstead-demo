import { describe, expect, it } from "vitest";
import {
  FIXED_DEMO_NOW,
  compareTimestamps,
  currentRelease,
  executeCommand,
  isReleaseReady,
  releaseIsCurrent,
  requireCommand,
  selectBoard,
  selectBoardLane,
  selectCaseProgress,
  selectLaneReason,
  type Command,
} from "@everstead/domain-core";
import { seedCaseById, seedCases } from "@everstead/seed";

function get(id: string) {
  const value = seedCaseById(id);
  if (!value) throw new Error(`Missing seed ${id}`);
  return value;
}

describe("board semantics", () => {
  it("uses the fixed demonstration clock and instant-safe timestamp comparison", () => {
    expect(FIXED_DEMO_NOW).toBe("2026-11-02T14:00:00Z");
    expect(compareTimestamps("2026-11-02T09:00:00-05:00", FIXED_DEMO_NOW)).toBe(0);
    expect(compareTimestamps("2026-11-02T14:00:01Z", FIXED_DEMO_NOW)).toBeGreaterThan(0);
  });

  it("applies blocker and invalidation precedence", () => {
    expect(selectBoardLane(get("case-001"), FIXED_DEMO_NOW)).toBe("blocked");
    expect(selectBoardLane(get("case-006"), FIXED_DEMO_NOW)).toBe("blocked");
    expect(selectBoardLane(get("case-005"), FIXED_DEMO_NOW)).toBe("released");
  });

  it("sorts expedited work by due instant and hides archived cases", () => {
    const board = selectBoard(seedCases, FIXED_DEMO_NOW);
    expect(board.ready.map((item) => item.id)).toEqual(["case-004", "case-009"]);
    expect(board.order.flatMap((lane) => board[lane]).some((item) => item.id === "case-010")).toBe(false);
  });
});

describe("release lineage", () => {
  it("requires all seven tracks and no open blocker", () => {
    expect(isReleaseReady(get("case-004"))).toBe(true);
    expect(isReleaseReady(get("case-001"))).toBe(false);
    expect(selectCaseProgress(get("case-004"))).toEqual({ approved: 7, total: 7, percent: 100 });
  });

  it("invalidates an issued release and preserves its history when evidence changes", () => {
    const original = get("case-005");
    expect(releaseIsCurrent(original)).toBe(true);
    expect(currentRelease(original)?.snapshot.decedent).toEqual(original.decedent);
    expect(currentRelease(original)?.snapshot.tracks.find((track) => track.id === "record")?.evidence[0].revision).toBe(1);
    const changed = requireCommand(executeCommand(original, {
      type: "upsert_evidence",
      caseId: original.id,
      trackId: "record",
      evidence: {
        id: "ev-record", label: "revised record", externalRef: "SYN-CASE-005-RECORD-001", revision: 2,
        receivedAt: FIXED_DEMO_NOW, source: "case_system", epistemicClass: "authoritative_source",
      },
      actorId: "reviewer-1", actorPersona: "review_specialist", at: FIXED_DEMO_NOW, expectedVersion: original.version,
    }));
    expect(currentRelease(changed)?.status).toBe("invalidated");
    expect(changed.tracks.record.status).toBe("collecting");
    expect(isReleaseReady(changed)).toBe(false);
    expect(changed.releases).toHaveLength(1);
    expect(new Set(changed.audit.map((item) => item.id)).size).toBe(changed.audit.length);
    expect(changed.audit.some((item) => item.type === "release_invalidated")).toBe(true);
  });

  it("invalidates a stale bound release before it can be issued", () => {
    const ready = get("case-004");
    const bound = requireCommand(executeCommand(ready, {
      type: "bind_release", caseId: ready.id, releaseId: "REL-BOUND-TEST", actorId: "release-1",
      actorPersona: "release_manager", at: FIXED_DEMO_NOW, expectedVersion: ready.version,
    }));
    const changed = requireCommand(executeCommand(bound, {
      type: "upsert_evidence", caseId: bound.id, trackId: "identity",
      evidence: {
        id: "ev-identity", label: "updated identity reference", externalRef: "SYN-CASE-004-IDENTITY-001",
        revision: 2, receivedAt: FIXED_DEMO_NOW, source: "edrs", epistemicClass: "authoritative_source",
      },
      actorId: "reviewer-1", actorPersona: "review_specialist", at: FIXED_DEMO_NOW, expectedVersion: bound.version,
    }));
    expect(currentRelease(changed)?.status).toBe("invalidated");
    const issue = executeCommand(changed, {
      type: "issue_release", caseId: changed.id, actorId: "release-1", actorPersona: "release_manager",
      at: FIXED_DEMO_NOW, expectedVersion: changed.version,
    });
    expect(issue).toMatchObject({ ok: false, code: "NOT_RELEASE_READY" });
  });

  it("never binds over an issued release but allows a new id after invalidation", () => {
    const issued = get("case-005");
    expect(executeCommand(issued, {
      type: "bind_release", caseId: issued.id, releaseId: "REL-SECOND", actorId: "release-1",
      actorPersona: "release_manager", at: FIXED_DEMO_NOW, expectedVersion: issued.version,
    })).toMatchObject({ ok: false, code: "RELEASE_ALREADY_ACTIVE" });

    const invalidated = get("case-006");
    const reviewReady = requireCommand(executeCommand(invalidated, {
      type: "set_track_status", caseId: invalidated.id, trackId: "identity", status: "ready_for_review",
      actorId: "coordinator-1", actorPersona: "intake_coordinator", at: FIXED_DEMO_NOW, expectedVersion: invalidated.version,
    }));
    const inReview = requireCommand(executeCommand(reviewReady, {
      type: "set_track_status", caseId: reviewReady.id, trackId: "identity", status: "in_review",
      actorId: "reviewer-1", actorPersona: "review_specialist", at: FIXED_DEMO_NOW, expectedVersion: reviewReady.version,
    }));
    const approved = requireCommand(executeCommand(inReview, {
      type: "set_track_status", caseId: inReview.id, trackId: "identity", status: "approved",
      actorId: "reviewer-1", actorPersona: "review_specialist", at: FIXED_DEMO_NOW, expectedVersion: inReview.version,
    }));
    expect(selectBoardLane(approved, FIXED_DEMO_NOW)).toBe("ready");
    expect(selectLaneReason(approved, FIXED_DEMO_NOW)).toMatchObject({ code: "RELEASE_REBIND_REQUIRED", nextAction: "Bind a new release attempt." });
    expect(executeCommand(approved, {
      type: "bind_release", caseId: approved.id, releaseId: "REL-260106", actorId: "release-1",
      actorPersona: "release_manager", at: FIXED_DEMO_NOW, expectedVersion: approved.version,
    })).toMatchObject({ ok: false, code: "RELEASE_ID_REUSED" });
    const rebound = requireCommand(executeCommand(approved, {
      type: "bind_release", caseId: approved.id, releaseId: "REL-260106-R2", actorId: "release-1",
      actorPersona: "release_manager", at: FIXED_DEMO_NOW, expectedVersion: approved.version,
    }));
    expect(rebound.releases.map((item) => item.id)).toEqual(["REL-260106", "REL-260106-R2"]);
    expect(selectLaneReason(rebound, FIXED_DEMO_NOW)).toMatchObject({ lane: "ready", code: "RELEASE_BOUND_AWAITING_ISSUE" });
  });
});

describe("command rejection paths", () => {
  it("returns NOT_FOUND for a mismatched runtime case id", () => {
    const caseFile = get("case-004");
    expect(executeCommand(caseFile, {
      type: "assign_case", caseId: "missing", ownerId: "coordinator-2", actorId: "supervisor-1",
      actorPersona: "supervisor", at: FIXED_DEMO_NOW, expectedVersion: caseFile.version,
    })).toMatchObject({ ok: false, code: "NOT_FOUND" });
  });

  it("rejects unauthorized and stale commands", () => {
    const caseFile = get("case-004");
    expect(executeCommand(caseFile, {
      type: "archive_case", caseId: caseFile.id, actorId: "requester-1", actorPersona: "requester",
      at: FIXED_DEMO_NOW, expectedVersion: caseFile.version,
    })).toMatchObject({ ok: false, code: "FORBIDDEN" });
    expect(executeCommand(caseFile, {
      type: "assign_case", caseId: caseFile.id, ownerId: "coordinator-2", actorId: "supervisor-1",
      actorPersona: "supervisor", at: FIXED_DEMO_NOW, expectedVersion: 99,
    })).toMatchObject({ ok: false, code: "VERSION_CONFLICT" });
  });

  it("enforces track transitions and evidence requirements", () => {
    const caseFile = get("case-002");
    expect(executeCommand(caseFile, {
      type: "set_track_status", caseId: caseFile.id, trackId: "authority", status: "approved",
      actorId: "reviewer-1", actorPersona: "review_specialist", at: FIXED_DEMO_NOW, expectedVersion: caseFile.version,
    })).toMatchObject({ ok: false, code: "DUPLICATE_BLOCKER" });
    expect(executeCommand(caseFile, {
      type: "set_track_status", caseId: caseFile.id, trackId: "authority", status: "ready_for_review",
      actorId: "coordinator-1", actorPersona: "intake_coordinator", at: FIXED_DEMO_NOW, expectedVersion: caseFile.version,
    })).toMatchObject({ ok: false, code: "EVIDENCE_REQUIRED" });
  });

  it("rejects duplicate blockers, missing blockers, and non-increasing evidence revisions", () => {
    const blocked = get("case-001");
    expect(executeCommand(blocked, {
      type: "add_blocker", caseId: blocked.id,
      blocker: { id: "blk-001", code: "DUPLICATE", summary: "duplicate", createdAt: FIXED_DEMO_NOW },
      actorId: "coordinator-1", actorPersona: "intake_coordinator", at: FIXED_DEMO_NOW, expectedVersion: blocked.version,
    })).toMatchObject({ ok: false, code: "INVALID_TRANSITION" });
    expect(executeCommand(blocked, {
      type: "resolve_blocker", caseId: blocked.id, blockerId: "missing", actorId: "coordinator-1",
      actorPersona: "intake_coordinator", at: FIXED_DEMO_NOW, expectedVersion: blocked.version,
    })).toMatchObject({ ok: false, code: "NOT_FOUND" });

    const ready = get("case-004");
    const existing = ready.tracks.identity.evidence[0];
    expect(executeCommand(ready, {
      type: "upsert_evidence", caseId: ready.id, trackId: "identity", evidence: { ...existing },
      actorId: "reviewer-1", actorPersona: "review_specialist", at: FIXED_DEMO_NOW, expectedVersion: ready.version,
    })).toMatchObject({ ok: false, code: "EVIDENCE_REVISION_CONFLICT" });
  });

  it("rejects invalid command and evidence timestamps", () => {
    const caseFile = get("case-004");
    expect(executeCommand(caseFile, {
      type: "assign_case", caseId: caseFile.id, ownerId: "coordinator-2", actorId: "supervisor-1",
      actorPersona: "supervisor", at: "not-a-time", expectedVersion: caseFile.version,
    })).toMatchObject({ ok: false, code: "INVALID_TIMESTAMP" });
    expect(executeCommand(caseFile, {
      type: "upsert_evidence", caseId: caseFile.id, trackId: "identity",
      evidence: { ...caseFile.tracks.identity.evidence[0], revision: 2, receivedAt: "invalid" },
      actorId: "reviewer-1", actorPersona: "review_specialist", at: FIXED_DEMO_NOW, expectedVersion: caseFile.version,
    })).toMatchObject({ ok: false, code: "INVALID_TIMESTAMP" });
  });

  it("returns NOT_FOUND for a runtime-invalid track", () => {
    const caseFile = get("case-002");
    const command = {
      type: "set_track_status", caseId: caseFile.id, trackId: "missing", status: "collecting",
      actorId: "coordinator-1", actorPersona: "intake_coordinator", at: FIXED_DEMO_NOW, expectedVersion: caseFile.version,
    } as unknown as Command;
    expect(executeCommand(caseFile, command)).toMatchObject({ ok: false, code: "NOT_FOUND" });
  });
});
