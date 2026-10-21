import type { Persona, PersonaId } from "./types";

export const PERSONAS: Readonly<Record<PersonaId, Persona>> = {
  intake_coordinator: {
    id: "intake_coordinator",
    label: "Intake coordinator",
    description: "Creates, routes, and completes incoming case material.",
    capabilities: ["case:read", "case:assign", "track:edit", "blocker:manage"],
  },
  review_specialist: {
    id: "review_specialist",
    label: "Review specialist",
    description: "Reviews evidence and records track decisions.",
    capabilities: ["case:read", "track:edit", "track:review", "blocker:manage"],
  },
  release_manager: {
    id: "release_manager",
    label: "Release manager",
    description: "Binds an approved snapshot and records release issuance.",
    capabilities: ["case:read", "release:bind", "release:issue", "audit:read"],
  },
  supervisor: {
    id: "supervisor",
    label: "Supervisor",
    description: "Manages exceptions, assignment, release, and archival.",
    capabilities: ["case:read", "case:assign", "track:edit", "track:review", "blocker:manage", "release:bind", "release:issue", "case:archive", "audit:read"],
  },
  auditor: {
    id: "auditor",
    label: "Auditor",
    description: "Reads case history and release lineage without changing it.",
    capabilities: ["case:read", "audit:read"],
  },
  requester: {
    id: "requester",
    label: "Requester",
    description: "Views request status and responds to action items.",
    capabilities: ["case:read"],
  },
};

export function personaCan(personaId: PersonaId, capability: Persona["capabilities"][number]): boolean {
  return PERSONAS[personaId].capabilities.includes(capability);
}
