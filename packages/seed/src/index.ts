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

function tracks(caseId: string, approvedCount: number, nextStatus: TrackStatus = "collecting"): Record<TrackId, Track> {
  return TRACK_IDS.reduce<Record<TrackId, Track>>((result, id, index) => {
    const hasEvidence = index < approvedCount || (index === approvedCount && ["ready_for_review", "in_review"].includes(nextStatus));
    result[id] = {
      id,
      status: index < approvedCount ? "approved" : index === approvedCount ? nextStatus : "not_started",
      evidence: hasEvidence ? [{
        id: `ev-${id}`,
        label: `${id} source record`,
        externalRef: `SYN-${caseId.toUpperCase()}-${id.toUpperCase()}-001`,
        revision: 1,
        receivedAt: RECEIVED,
        source: index % 2 === 0 ? "case_system" : "edrs",
        epistemicClass: "authoritative_source",
      }] : [],
      reviewedAt: index < approvedCount ? "2026-10-30T17:00:00.000Z" : undefined,
    };
    return result;
  }, {} as Record<TrackId, Track>);
}

interface SeedOptions {
  id: string;
  reference: string;
  decedentName: string;
  informantName: string;
  relationship?: string;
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
    decedent: { displayName: options.decedentName, externalRef: `SYN-DEC-${options.id.toUpperCase()}` },
    informant: {
      displayName: options.informantName,
      relationship: options.relationship ?? "Authorized requester",
      externalRef: `SYN-INF-${options.id.toUpperCase()}`,
    },
    requestType: options.requestType ?? "certificate_and_clearance",
    jurisdiction: options.jurisdiction,
    priority: options.priority ?? "standard",
    receivedAt: RECEIVED,
    dueAt: options.dueAt,
    ownerId: "demo-coordinator",
    tracks: tracks(options.id, options.approvedCount, options.nextStatus),
    blockers: options.blocker ? [{ ...options.blocker, createdAt: "2026-10-31T16:00:00.000Z" }] : [],
    releases: [],
    audit: [],
    archivedAt: options.archivedAt,
  };
}

function issued(caseFile: CaseFile, releaseId: string): CaseFile {
  const bound = requireCommand(executeCommand(caseFile, {
    type: "bind_release",
    caseId: caseFile.id,
    releaseId,
    actorId: "demo-release-manager",
    actorPersona: "release_manager",
    at: "2026-11-02T12:00:00.000Z",
    expectedVersion: caseFile.version,
  }));
  return requireCommand(executeCommand(bound, {
    type: "issue_release",
    caseId: bound.id,
    actorId: "demo-release-manager",
    actorPersona: "release_manager",
    at: "2026-11-02T13:00:00.000Z",
    expectedVersion: bound.version,
  }));
}

const released = issued(makeCase({
  id: "case-005", reference: "EV-260105", decedentName: "Juniper Field", informantName: "Morgan Field",
  jurisdiction: "North Harbor", dueAt: "2026-11-03T22:00:00.000Z", approvedCount: 7,
}), "REL-260105");

const beforeInvalidation = issued(makeCase({
  id: "case-006", reference: "EV-260106", decedentName: "Marlowe Dune", informantName: "Avery Dune", jurisdiction: "Lake Borough",
  dueAt: "2026-11-04T22:00:00.000Z", approvedCount: 7,
}), "REL-260106");

const invalidated = requireCommand(executeCommand(beforeInvalidation, {
  type: "upsert_evidence",
  caseId: beforeInvalidation.id,
  trackId: "identity",
  evidence: {
    id: "ev-identity",
    label: "identity source record",
    externalRef: "SYN-IDENTITY-001",
    revision: 2,
    receivedAt: "2026-11-02T13:30:00.000Z",
    source: "edrs",
    epistemicClass: "authoritative_source",
  },
  actorId: "demo-reviewer",
  actorPersona: "review_specialist",
  at: "2026-11-02T13:31:00.000Z",
  expectedVersion: beforeInvalidation.version,
}));

/** Ten deterministic, wholly synthetic cases spanning every board rule and release state. */
export const seedCases: readonly CaseFile[] = [
  makeCase({
    id: "case-001", reference: "EV-260101", decedentName: "Aster Rowan", informantName: "Emery Rowan", jurisdiction: "North Harbor",
    priority: "expedited", dueAt: "2026-11-01T22:00:00.000Z", approvedCount: 3,
    blocker: { id: "blk-001", code: "SOURCE_MISMATCH", summary: "A source record needs reconciliation." },
  }),
  makeCase({
    id: "case-002", reference: "EV-260102", decedentName: "Cedar Finch", informantName: "Robin Finch",
    jurisdiction: "Pine County", dueAt: "2026-11-02T13:00:00.000Z", approvedCount: 2,
  }),
  makeCase({
    id: "case-003", reference: "EV-260103", decedentName: "Linden Gray", informantName: "Skyler Gray", jurisdiction: "Pine County",
    dueAt: "2026-11-05T22:00:00.000Z", approvedCount: 4, nextStatus: "in_review",
  }),
  makeCase({
    id: "case-004", reference: "EV-260104", decedentName: "Bramble Loom", informantName: "Riley Loom",
    jurisdiction: "Lake Borough", priority: "expedited", dueAt: "2026-11-02T20:00:00.000Z", approvedCount: 7,
  }),
  released,
  invalidated,
  makeCase({
    id: "case-007", reference: "EV-260107", decedentName: "Wren Hollis", informantName: "Parker Hollis", jurisdiction: "North Harbor",
    dueAt: "2026-11-06T22:00:00.000Z", approvedCount: 1, nextStatus: "needs_action",
  }),
  makeCase({
    id: "case-008", reference: "EV-260108", decedentName: "Kestrel Page", informantName: "Reese Page",
    jurisdiction: "West Mere", dueAt: "2026-11-07T22:00:00.000Z", approvedCount: 5, nextStatus: "ready_for_review",
  }),
  makeCase({
    id: "case-009", reference: "EV-260109", decedentName: "Sable Mercer", informantName: "Quinn Mercer", jurisdiction: "West Mere",
    priority: "expedited", requestType: "clearance", dueAt: "2026-11-03T18:00:00.000Z", approvedCount: 7,
  }),
  makeCase({
    id: "case-010", reference: "EV-260110", decedentName: "Orchard Bell", informantName: "Taylor Bell",
    jurisdiction: "North Harbor", requestType: "certificate", dueAt: "2026-10-30T22:00:00.000Z",
    approvedCount: 7, archivedAt: "2026-11-01T16:00:00.000Z",
  }),
] as const;

export const seedCaseById = (id: string): CaseFile | undefined => seedCases.find((item) => item.id === id);
