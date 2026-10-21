export const TRACK_IDS = [
  "intake",
  "identity",
  "authority",
  "record",
  "fees",
  "clearances",
  "release",
] as const;

export type TrackId = (typeof TRACK_IDS)[number];
export type TrackStatus =
  | "not_started"
  | "collecting"
  | "needs_action"
  | "ready_for_review"
  | "in_review"
  | "approved"
  | "waived";

export type PersonaId =
  | "intake_coordinator"
  | "review_specialist"
  | "release_manager"
  | "supervisor"
  | "auditor"
  | "requester";

export interface Persona {
  id: PersonaId;
  label: string;
  description: string;
  capabilities: readonly Capability[];
}

export type Capability =
  | "case:read"
  | "case:assign"
  | "track:edit"
  | "track:review"
  | "blocker:manage"
  | "release:bind"
  | "release:issue"
  | "case:archive"
  | "audit:read";

export interface EvidenceRef {
  id: string;
  label: string;
  revision: number;
  receivedAt: string;
  source: "edrs" | "case_system" | "upload" | "attestation";
}

export interface Track {
  id: TrackId;
  status: TrackStatus;
  assigneeId?: string;
  evidence: readonly EvidenceRef[];
  note?: string;
  reviewedAt?: string;
}

export interface Blocker {
  id: string;
  code: string;
  summary: string;
  createdAt: string;
  resolvedAt?: string;
}

export interface ReleaseBinding {
  id: string;
  status: "bound" | "issued" | "invalidated";
  fingerprint: string;
  boundAt: string;
  boundBy: string;
  issuedAt?: string;
  issuedBy?: string;
  invalidatedAt?: string;
  invalidationReason?: string;
}

export interface AuditEvent {
  id: string;
  at: string;
  actorId: string;
  type: Command["type"] | "release_invalidated";
  summary: string;
}

export interface CaseFile {
  id: string;
  reference: string;
  version: number;
  subject: {
    displayName: string;
    kind: "person" | "organization";
    externalRef: string;
  };
  requestType: "certificate" | "clearance" | "certificate_and_clearance";
  jurisdiction: string;
  priority: "standard" | "expedited";
  receivedAt: string;
  dueAt: string;
  ownerId?: string;
  tracks: Readonly<Record<TrackId, Track>>;
  blockers: readonly Blocker[];
  release?: ReleaseBinding;
  audit: readonly AuditEvent[];
  archivedAt?: string;
}

interface CommandMeta {
  at: string;
  actorId: string;
  expectedVersion: number;
}

export type Command =
  | (CommandMeta & { type: "assign_case"; ownerId: string })
  | (CommandMeta & { type: "set_track_status"; trackId: TrackId; status: TrackStatus; note?: string })
  | (CommandMeta & { type: "upsert_evidence"; trackId: TrackId; evidence: EvidenceRef })
  | (CommandMeta & { type: "add_blocker"; blocker: Omit<Blocker, "resolvedAt"> })
  | (CommandMeta & { type: "resolve_blocker"; blockerId: string })
  | (CommandMeta & { type: "bind_release"; releaseId: string })
  | (CommandMeta & { type: "issue_release" })
  | (CommandMeta & { type: "archive_case" });

export type BoardLane = "blocked" | "attention" | "review" | "ready" | "released";

export interface BoardModel extends Record<BoardLane, readonly CaseFile[]> {
  order: readonly BoardLane[];
  labels: Readonly<Record<BoardLane, string>>;
}

export type CommandResult =
  | { ok: true; caseFile: CaseFile }
  | { ok: false; code: "VERSION_CONFLICT" | "NOT_FOUND" | "INVALID_TRANSITION" | "NOT_RELEASE_READY" | "ALREADY_ARCHIVED"; message: string };
