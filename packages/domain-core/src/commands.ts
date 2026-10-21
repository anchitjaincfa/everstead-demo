import { isReleaseReady, releaseFingerprint } from "./rules";
import type { AuditEvent, CaseFile, Command, CommandResult, Track } from "./types";

function event(command: Command, summary: string): AuditEvent {
  return {
    id: `evt-${command.at}-${command.type}`,
    at: command.at,
    actorId: command.actorId,
    type: command.type,
    summary,
  };
}

function succeed(before: CaseFile, candidate: CaseFile, command: Command, summary: string, affectsRelease = true): CommandResult {
  let next = candidate;
  if (
    affectsRelease &&
    before.release?.status === "issued" &&
    before.release.fingerprint !== releaseFingerprint(candidate)
  ) {
    next = {
      ...candidate,
      release: {
        ...before.release,
        status: "invalidated",
        invalidatedAt: command.at,
        invalidationReason: `Release inputs changed after issuance (${command.type}).`,
      },
      audit: [
        ...candidate.audit,
        {
          id: `evt-${command.at}-release-invalidated`,
          at: command.at,
          actorId: command.actorId,
          type: "release_invalidated",
          summary: "Issued release invalidated because a bound input changed.",
        },
      ],
    };
  }
  return { ok: true, caseFile: { ...next, version: before.version + 1, audit: [...next.audit, event(command, summary)] } };
}

export function executeCommand(caseFile: CaseFile, command: Command): CommandResult {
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
      const evidence = [...current.evidence.filter((item) => item.id !== command.evidence.id), command.evidence];
      return succeed(caseFile, { ...caseFile, tracks: { ...caseFile.tracks, [command.trackId]: { ...current, evidence } } }, command, `Recorded evidence ${command.evidence.id}.`);
    }
    case "add_blocker":
      if (caseFile.blockers.some((item) => item.id === command.blocker.id)) {
        return { ok: false, code: "INVALID_TRANSITION", message: `Blocker ${command.blocker.id} already exists.` };
      }
      return succeed(caseFile, { ...caseFile, blockers: [...caseFile.blockers, command.blocker] }, command, `Added blocker ${command.blocker.code}.`);
    case "resolve_blocker": {
      if (!caseFile.blockers.some((item) => item.id === command.blockerId)) {
        return { ok: false, code: "NOT_FOUND", message: `Blocker ${command.blockerId} was not found.` };
      }
      return succeed(caseFile, { ...caseFile, blockers: caseFile.blockers.map((item) => item.id === command.blockerId ? { ...item, resolvedAt: command.at } : item) }, command, `Resolved blocker ${command.blockerId}.`);
    }
    case "bind_release":
      if (!isReleaseReady(caseFile)) {
        return { ok: false, code: "NOT_RELEASE_READY", message: "Every track must be approved or waived and all blockers resolved." };
      }
      return succeed(caseFile, {
        ...caseFile,
        release: { id: command.releaseId, status: "bound", fingerprint: releaseFingerprint(caseFile), boundAt: command.at, boundBy: command.actorId },
      }, command, `Bound release ${command.releaseId} to the approved snapshot.`, false);
    case "issue_release":
      if (!caseFile.release || caseFile.release.status !== "bound" || caseFile.release.fingerprint !== releaseFingerprint(caseFile) || !isReleaseReady(caseFile)) {
        return { ok: false, code: "NOT_RELEASE_READY", message: "A current bound release and release-ready case are required." };
      }
      return succeed(caseFile, { ...caseFile, release: { ...caseFile.release, status: "issued", issuedAt: command.at, issuedBy: command.actorId } }, command, `Issued release ${caseFile.release.id}.`, false);
    case "archive_case":
      if (caseFile.archivedAt) return { ok: false, code: "ALREADY_ARCHIVED", message: "Case is already archived." };
      return succeed(caseFile, { ...caseFile, archivedAt: command.at }, command, "Archived case.", false);
  }
}

export function requireCommand(result: CommandResult): CaseFile {
  if (!result.ok) throw new Error(`${result.code}: ${result.message}`);
  return result.caseFile;
}
