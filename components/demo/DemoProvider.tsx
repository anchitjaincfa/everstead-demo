"use client";

import {
  executeCommand,
  FIXED_DEMO_NOW,
  PERSONAS,
  type Command,
  type CommandResult,
  type CaseFile,
  type PersonaId,
} from "@everstead/domain-core";
import { seedCases } from "@everstead/seed";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

interface DemoContextValue {
  cases: readonly CaseFile[];
  now: string;
  persona: PersonaId;
  personaLabel: string;
  resetVersion: number;
  resetDemo: () => void;
  setPersona: (persona: PersonaId) => void;
  shiftClock: (days: number) => void;
  runCommand: (command: Command) => CommandResult;
}

const DemoContext = createContext<DemoContextValue | null>(null);

export function DemoProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [cases, setCases] = useState<readonly CaseFile[]>(seedCases);
  const [persona, setPersona] = useState<PersonaId>("intake_coordinator");
  const [now, setNow] = useState(FIXED_DEMO_NOW);
  const [resetVersion, setResetVersion] = useState(0);

  const shiftClock = useCallback((days: number) => {
    setNow((current) => {
      const next = new Date(current);
      next.setUTCDate(next.getUTCDate() + days);
      return next.toISOString();
    });
  }, []);

  const resetDemo = useCallback(() => {
    setCases(seedCases);
    setPersona("intake_coordinator");
    setNow(FIXED_DEMO_NOW);
    setResetVersion((version) => version + 1);
  }, []);

  const runCommand = useCallback((command: Command): CommandResult => {
    const currentCase = cases.find((item) => item.id === command.caseId);
    if (!currentCase) return { ok: false, code: "NOT_FOUND", message: `Case ${command.caseId} was not found.` };
    const result = executeCommand(currentCase, command);
    if (result.ok) {
      const nextCase = result.caseFile;
      setCases((current) => current.map((item) => item.id === command.caseId ? nextCase : item));
    }
    return result;
  }, [cases]);

  const value = useMemo<DemoContextValue>(() => ({
    cases,
    now,
    persona,
    personaLabel: PERSONAS[persona].label,
    resetVersion,
    resetDemo,
    runCommand,
    setPersona,
    shiftClock,
  }), [cases, now, persona, resetDemo, resetVersion, runCommand, shiftClock]);

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemo(): DemoContextValue {
  const context = useContext(DemoContext);
  if (!context) throw new Error("useDemo must be used within DemoProvider");
  return context;
}
