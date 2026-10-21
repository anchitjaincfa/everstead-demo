import { describe, expect, it } from "vitest";
import {
  FIXED_DEMO_NOW,
  executeCommand,
  isReleaseReady,
  releaseIsCurrent,
  requireCommand,
  selectBoard,
  selectBoardLane,
  selectCaseProgress,
} from "@everstead/domain-core";
import { seedCaseById, seedCases } from "@everstead/seed";

function get(id: string) {
  const value = seedCaseById(id);
  if (!value) throw new Error(`Missing seed ${id}`);
  return value;
}

describe("board semantics", () => {
  it("uses the fixed demonstration clock", () => {
    expect(FIXED_DEMO_NOW).toBe("2026-11-02T14:00:00Z");
  });

  it("applies blocker and invalidation precedence", () => {
    expect(selectBoardLane(get("case-001"), FIXED_DEMO_NOW)).toBe("blocked");
    expect(selectBoardLane(get("case-006"), FIXED_DEMO_NOW)).toBe("blocked");
    expect(selectBoardLane(get("case-005"), FIXED_DEMO_NOW)).toBe("released");
  });

  it("sorts expedited work first within each lane and hides archived cases", () => {
    const board = selectBoard(seedCases, FIXED_DEMO_NOW);
    expect(board.ready.map((item) => item.id)).toEqual(["case-009", "case-004"]);
    expect(board.order.flatMap((lane) => board[lane]).some((item) => item.id === "case-010")).toBe(false);
  });
});

describe("release lineage", () => {
  it("requires all seven tracks and no open blocker", () => {
    expect(isReleaseReady(get("case-004"))).toBe(true);
    expect(isReleaseReady(get("case-001"))).toBe(false);
    expect(selectCaseProgress(get("case-004"))).toEqual({ approved: 7, total: 7, percent: 100 });
  });

  it("invalidates an issued release when bound evidence changes", () => {
    const original = get("case-005");
    expect(releaseIsCurrent(original)).toBe(true);
    const changed = requireCommand(executeCommand(original, {
      type: "upsert_evidence",
      trackId: "record",
      evidence: { id: "ev-record", label: "revised record", revision: 2, receivedAt: FIXED_DEMO_NOW, source: "case_system" },
      actorId: "reviewer-1",
      at: FIXED_DEMO_NOW,
      expectedVersion: original.version,
    }));
    expect(changed.release?.status).toBe("invalidated");
    expect(changed.audit.some((item) => item.type === "release_invalidated")).toBe(true);
  });

  it("rejects stale commands", () => {
    const result = executeCommand(get("case-004"), {
      type: "assign_case",
      ownerId: "coordinator-2",
      actorId: "supervisor-1",
      at: FIXED_DEMO_NOW,
      expectedVersion: 99,
    });
    expect(result).toMatchObject({ ok: false, code: "VERSION_CONFLICT" });
  });
});
