"use client";

import {
  FIXED_DEMO_NOW,
  PERSONAS,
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

  const value = useMemo<DemoContextValue>(() => ({
    cases,
    now,
    persona,
    personaLabel: PERSONAS[persona].label,
    resetVersion,
    resetDemo,
    setPersona,
    shiftClock,
  }), [cases, now, persona, resetDemo, resetVersion, shiftClock]);

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemo(): DemoContextValue {
  const context = useContext(DemoContext);
  if (!context) throw new Error("useDemo must be used within DemoProvider");
  return context;
}
