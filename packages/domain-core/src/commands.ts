import { COMMAND_CAPABILITIES, personaCan } from "./personas";
import { currentRelease, isReleaseReady, isValidTimestamp, releaseFingerprint, releaseSnapshot } from "./rules";
import type { AuditEvent, Capability, CaseFile, Command, CommandResult, Track, TrackStatus } from "./types";

export const TRACK_TRANSITIONS: Readonly<Record<TrackStatus, readonly TrackStatus[]>> = {
  not_started: ["collecting", "waived"],
  collecting: ["needs_action", "ready_for_review", "waived"],
  needs_action: ["collecting", "ready_for_review", "waived"],
  ready_for_review: ["in_review", "collecting", "needs_action"],
  in_review: ["approved", "collecting", "needs_action"],
  approved: ["collecting", "needs_action"],
  waived: ["collecting"],
};

export function requiredCapability(command: Command): Capability {
  if (command.type === "set_track_status" && ["approved", "waived"].includes(command.status)) return "track:review";
  return COMMAND_CAPABILITIES[command.type];
}

function eventId(caseFile: CaseFile, command: Command, suffix: string = command.type): string {
  return `evt-${caseFile.id}-v${caseFile.version + 1}-${suffix}`;
}

function event(caseFile: CaseFile, command: Command, summary: string): AuditEvent {
  return { id: eventId(caseFile, command), at: command.at, actorId: command.actorId, type: command.type, summary };
}

function replaceCurrentRelease(caseFile: CaseFile, replacement: CaseFile["releases"][number]): CaseFile["releases"] {
  return [...caseFile.releases.slice(0, -1), replacement];
}

function succeed(before: CaseFile, candidate: CaseFile, command: Command, summary: string, affectsRelease = true): CommandResult {
  let next = candidate;
  const release = currentRelease(before);
  if (affectsRelease && release && ["bound", "issued"].includes(release.status) && release.fingerprint !== releaseFingerprint(candidate)) {
    const invalidated = {
      ...release,
      status: "invalidated" as const,
      invalidatedAt: command.at,
      invalidationReason: `Bound release inputs changed (${command.type}).`,
    };
    next = {
      ...candidate,
      releases: replaceCurrentRelease(candidate, invalidated),
      audit: [...candidate.audit, {
        id: eventId(before, command, "release-invalidated"),
        at: command.at,
        actorId: command.actorId,
        type: "release_invalidated",
        summary: `Release ${release.id} invalidated because a bound input changed.`,
      }],
    };
  }
  return { ok: true, caseFile: { ...next, version: before.version + 1, audit: [...next.audit, event(before, command, summary)] } };
}

export function executeCommand(caseFile: CaseFile, command: Command): CommandResult {
  if (caseFile.id !== command.caseId) {
    return { ok: false, code: "NOT_FOUND", message: `Case ${command.caseId} was not found.` };
  }
  if (!personaCan(command.actorPersona, requiredCapability(command))) {
    return { ok: false, code: "FORBIDDEN", message: `${command.actorPersona} cannot execute ${command.type}.` };
  }
  if (!isValidTimestamp(command.at)) {
    return { ok: false, code: "INVALID_TIMESTAMP", message: `Command timestamp ${command.at} is invalid.` };
  }
  if (caseFile.version !== command.expectedVersion) {
    return { ok: false, code: "VERSION_CONFLICT", message: `Expected version ${command.expectedVersion}; received ${caseFile.version}.` };
  }
  if (caseFile.archivedAt && command.type !== "archive_case") {
    return { ok: false, code: "ALREADY_ARCHIVED", message: "Archived cases are read-only." };
  }

  switch (command.type) {
    case "assign_case":
      return succeed(caseFile, { ...caseFile, ownerId: command.ownerId }, command, `Assigned case to ${command.ownerId}.`, false);
    case "set_track_status": {
      const current = caseFile.tracks[command.trackId];
      if (!current) return { ok: false, code: "NOT_FOUND", message: `Track ${command.trackId} was not found.` };
      if (!TRACK_TRANSITIONS[current.status].includes(command.status)) {
        return { ok: false, code: "INVALID_TRANSITION", message: `${current.status} cannot transition directly to ${command.status}.` };
      }
      if (["ready_for_review", "in_review", "approved"].includes(command.status) && current.evidence.length === 0) {
        return { ok: false, code: "EVIDENCE_REQUIRED", message: `${command.trackId} needs at least one evidence reference before review or approval.` };
      }
      if (command.status === "waived" && !command.note?.trim()) {
        return { ok: false, code: "EVIDENCE_REQUIRED", message: "A waiver requires an explanatory note." };
      }
      const track: Track = {
        ...current,
        status: command.status,
        note: command.note ?? current.note,
        reviewedAt: ["approved", "waived"].includes(command.status) ? command.at : undefined,
      };
      return succeed(caseFile, { ...caseFile, tracks: { ...caseFile.tracks, [command.trackId]: track } }, command, `Set ${command.trackId} to ${command.status}.`);
    }
    case "upsert_evidence": {
      const current = caseFile.tracks[command.trackId];
      if (!current) return { ok: false, code: "NOT_FOUND", message: `Track ${command.trackId} was not found.` };
      const previous = current.evidence.find((item) => item.id === command.evidence.id);
      if (!isValidTimestamp(command.evidence.receivedAt)) {
        return { ok: false, code: "INVALID_TIMESTAMP", message: `Evidence timestamp ${command.evidence.receivedAt} is invalid.` };
      }
      if (!command.evidence.externalRef.trim() || command.evidence.revision < 1 || (previous && command.evidence.revision <= previous.revision)) {
        return { ok: false, code: "EVIDENCE_REVISION_CONFLICT", message: "Evidence needs an external reference and a strictly increasing positive revision." };
      }
      const evidence = [...current.evidence.filter((item) => item.id !== command.evidence.id), command.evidence];
      const needsRenewedReview = ["ready_for_review", "in_review", "approved"].includes(current.status);
      const track: Track = {
        ...current,
        evidence,
        status: needsRenewedReview ? "collecting" : current.status,
        reviewedAt: needsRenewedReview ? undefined : current.reviewedAt,
        note: needsRenewedReview ? `Evidence revision ${command.evidence.revision} requires renewed review.` : current.note,
      };
      return succeed(caseFile, { ...caseFile, tracks: { ...caseFile.tracks, [command.trackId]: track } }, command, `Recorded evidence ${command.evidence.id} revision ${command.evidence.revision}.`);
    }
    case "add_blocker":
      if (!isValidTimestamp(command.blocker.createdAt)) {
        return { ok: false, code: "INVALID_TIMESTAMP", message: `Blocker timestamp ${command.blocker.createdAt} is invalid.` };
      }
      if (caseFile.blockers.some((item) => item.id === command.blocker.id)) {
        return { ok: false, code: "DUPLICATE_BLOCKER", message: `Blocker ${command.blocker.id} already exists.` };
      }
      return succeed(caseFile, { ...caseFile, blockers: [...caseFile.blockers, command.blocker] }, command, `Added blocker ${command.blocker.code}.`);
    case "resolve_blocker": {
      const blocker = caseFile.blockers.find((item) => item.id === command.blockerId);
      if (!blocker) return { ok: false, code: "NOT_FOUND", message: `Blocker ${command.blockerId} was not found.` };
      if (blocker.resolvedAt) return { ok: false, code: "INVALID_TRANSITION", message: `Blocker ${command.blockerId} is already resolved.` };
      return succeed(caseFile, { ...caseFile, blockers: caseFile.blockers.map((item) => item.id === command.blockerId ? { ...item, resolvedAt: command.at } : item) }, command, `Resolved blocker ${command.blockerId}.`);
    }
    case "bind_release": {
      const active = currentRelease(caseFile);
      if (active && active.status !== "invalidated") {
        return { ok: false, code: "RELEASE_ALREADY_ACTIVE", message: `Release ${active.id} is already ${active.status}.` };
      }
      if (caseFile.releases.some((item) => item.id === command.releaseId)) {
        return { ok: false, code: "RELEASE_ID_REUSED", message: `Release id ${command.releaseId} has already been used.` };
      }
      if (!isReleaseReady(caseFile)) {
        return { ok: false, code: "NOT_RELEASE_READY", message: "Every track must be approved or waived and all blockers resolved." };
      }
      return succeed(caseFile, {
        ...caseFile,
        releases: [...caseFile.releases, {
          id: command.releaseId,
          status: "bound",
          fingerprint: releaseFingerprint(caseFile),
          snapshot: releaseSnapshot(caseFile),
          boundAt: command.at,
          boundBy: command.actorId,
        }],
      }, command, `Bound release ${command.releaseId} to the approved snapshot.`, false);
    }
    case "issue_release": {
      const release = currentRelease(caseFile);
      if (!release || release.status !== "bound" || release.fingerprint !== releaseFingerprint(caseFile) || !isReleaseReady(caseFile)) {
        return { ok: false, code: "NOT_RELEASE_READY", message: "A current bound release and release-ready case are required." };
      }
      const issued = { ...release, status: "issued" as const, issuedAt: command.at, issuedBy: command.actorId };
      return succeed(caseFile, { ...caseFile, releases: replaceCurrentRelease(caseFile, issued) }, command, `Issued release ${release.id}.`, false);
    }
    case "archive_case":
      if (caseFile.archivedAt) return { ok: false, code: "ALREADY_ARCHIVED", message: "Case is already archived." };
      return succeed(caseFile, { ...caseFile, archivedAt: command.at }, command, "Archived case.", false);
  }
}

export function requireCommand(result: CommandResult): CaseFile {
  if (!result.ok) throw new Error(`${result.code}: ${result.message}`);
  return result.caseFile;
}
