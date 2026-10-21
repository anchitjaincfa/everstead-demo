import {
  TRACK_IDS,
  executeCommand,
  requireCommand,
  type CaseFile,
  type Track,
  type TrackId,
  type TrackStatus,
} from "@everstead/domain-core";

const RECEIVED = "2026-10-28T15:30:00.000Z";

function tracks(approvedCount: number, nextStatus: TrackStatus = "collecting"): Record<TrackId, Track> {
  return TRACK_IDS.reduce<Record<TrackId, Track>>((result, id, index) => {
    result[id] = {
      id,
      status: index < approvedCount ? "approved" : index === approvedCount ? nextStatus : "not_started",
      evidence: index < approvedCount ? [{
        id: `ev-${id}`,
        label: `${id} source record`,
        revision: 1,
        receivedAt: RECEIVED,
        source: index % 2 === 0 ? "case_system" : "edrs",
      }] : [],
      reviewedAt: index < approvedCount ? "2026-10-30T17:00:00.000Z" : undefined,
    };
    return result;
  }, {} as Record<TrackId, Track>);
}

interface SeedOptions {
  id: string;
  reference: string;
  name: string;
  kind?: "person" | "organization";
  requestType?: CaseFile["requestType"];
  jurisdiction: string;
  priority?: CaseFile["priority"];
  dueAt: string;
  approvedCount: number;
  nextStatus?: TrackStatus;
  blocker?: { id: string; code: string; summary: string };
  archivedAt?: string;
}

function makeCase(options: SeedOptions): CaseFile {
  return {
    id: options.id,
    reference: options.reference,
    version: 0,
    subject: { displayName: options.name, kind: options.kind ?? "person", externalRef: `SYN-${options.id.toUpperCase()}` },
    requestType: options.requestType ?? "certificate_and_clearance",
    jurisdiction: options.jurisdiction,
    priority: options.priority ?? "standard",
    receivedAt: RECEIVED,
    dueAt: options.dueAt,
    ownerId: "demo-coordinator",
    tracks: tracks(options.approvedCount, options.nextStatus),
    blockers: options.blocker ? [{ ...options.blocker, createdAt: "2026-10-31T16:00:00.000Z" }] : [],
    audit: [],
    archivedAt: options.archivedAt,
  };
}

function issued(caseFile: CaseFile, releaseId: string): CaseFile {
  const bound = requireCommand(executeCommand(caseFile, {
    type: "bind_release",
    releaseId,
    actorId: "demo-release-manager",
    at: "2026-11-02T12:00:00.000Z",
    expectedVersion: caseFile.version,
  }));
  return requireCommand(executeCommand(bound, {
    type: "issue_release",
    actorId: "demo-release-manager",
    at: "2026-11-02T13:00:00.000Z",
    expectedVersion: bound.version,
  }));
}

const released = issued(makeCase({
  id: "case-005", reference: "EV-260105", name: "Juniper Field Studio", kind: "organization",
  jurisdiction: "North Harbor", dueAt: "2026-11-03T22:00:00.000Z", approvedCount: 7,
}), "REL-260105");

const beforeInvalidation = issued(makeCase({
  id: "case-006", reference: "EV-260106", name: "Marlowe Dune", jurisdiction: "Lake Borough",
  dueAt: "2026-11-04T22:00:00.000Z", approvedCount: 7,
}), "REL-260106");

const invalidated = requireCommand(executeCommand(beforeInvalidation, {
  type: "upsert_evidence",
  trackId: "identity",
  evidence: {
    id: "ev-identity",
    label: "identity source record",
    revision: 2,
    receivedAt: "2026-11-02T13:30:00.000Z",
    source: "edrs",
  },
  actorId: "demo-reviewer",
  at: "2026-11-02T13:31:00.000Z",
  expectedVersion: beforeInvalidation.version,
}));

/** Ten deterministic, wholly synthetic cases spanning every board rule and release state. */
export const seedCases: readonly CaseFile[] = [
  makeCase({
    id: "case-001", reference: "EV-260101", name: "Aster Rowan", jurisdiction: "North Harbor",
    priority: "expedited", dueAt: "2026-11-01T22:00:00.000Z", approvedCount: 3,
    blocker: { id: "blk-001", code: "SOURCE_MISMATCH", summary: "A source record needs reconciliation." },
  }),
  makeCase({
    id: "case-002", reference: "EV-260102", name: "Cedar Finch Cooperative", kind: "organization",
    jurisdiction: "Pine County", dueAt: "2026-11-02T13:00:00.000Z", approvedCount: 2,
  }),
  makeCase({
    id: "case-003", reference: "EV-260103", name: "Linden Gray", jurisdiction: "Pine County",
    dueAt: "2026-11-05T22:00:00.000Z", approvedCount: 4, nextStatus: "in_review",
  }),
  makeCase({
    id: "case-004", reference: "EV-260104", name: "Bramble & Loom", kind: "organization",
    jurisdiction: "Lake Borough", priority: "expedited", dueAt: "2026-11-02T20:00:00.000Z", approvedCount: 7,
  }),
  released,
  invalidated,
  makeCase({
    id: "case-007", reference: "EV-260107", name: "Wren Hollis", jurisdiction: "North Harbor",
    dueAt: "2026-11-06T22:00:00.000Z", approvedCount: 1, nextStatus: "needs_action",
  }),
  makeCase({
    id: "case-008", reference: "EV-260108", name: "Kestrel Paper Works", kind: "organization",
    jurisdiction: "West Mere", dueAt: "2026-11-07T22:00:00.000Z", approvedCount: 5, nextStatus: "ready_for_review",
  }),
  makeCase({
    id: "case-009", reference: "EV-260109", name: "Sable Mercer", jurisdiction: "West Mere",
    priority: "expedited", requestType: "clearance", dueAt: "2026-11-03T18:00:00.000Z", approvedCount: 7,
  }),
  makeCase({
    id: "case-010", reference: "EV-260110", name: "Old Orchard Assembly", kind: "organization",
    jurisdiction: "North Harbor", requestType: "certificate", dueAt: "2026-10-30T22:00:00.000Z",
    approvedCount: 7, archivedAt: "2026-11-01T16:00:00.000Z",
  }),
] as const;

export const seedCaseById = (id: string): CaseFile | undefined => seedCases.find((item) => item.id === id);
