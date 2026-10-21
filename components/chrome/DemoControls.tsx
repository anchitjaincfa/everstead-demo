"use client";

import { PERSONAS, type PersonaId } from "@everstead/domain-core";
import { useDemo } from "@/components/demo/DemoProvider";
import styles from "./chrome.module.css";

const personaIds = Object.keys(PERSONAS) as PersonaId[];

function formatClock(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/New_York",
    timeZoneName: "short",
  }).format(new Date(value));
}

export function DemoControls() {
  const { now, persona, resetDemo, setPersona, shiftClock } = useDemo();

  return (
    <div className={styles.controls} role="group" aria-label="Demo controls">
      <label className={styles.personaControl}>
        <span>Viewing as</span>
        <select
          aria-label="Demo persona"
          value={persona}
          onChange={(event) => setPersona(event.target.value as PersonaId)}
        >
          {personaIds.map((id) => <option value={id} key={id}>{PERSONAS[id].label}</option>)}
        </select>
      </label>

      <div className={styles.clock}>
        <span className={styles.clockLabel}>Scenario clock</span>
        <strong>{formatClock(now)}</strong>
        <div className={styles.clockActions}>
          <button type="button" onClick={() => shiftClock(-1)} aria-label="Move scenario clock back one day">−1d</button>
          <button type="button" onClick={() => shiftClock(1)} aria-label="Move scenario clock forward one day">+1d</button>
        </div>
      </div>

      <button className={styles.resetButton} type="button" onClick={resetDemo}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11a8 8 0 1 1 2.34 5.66M4 16v-5h5" /></svg>
        Reset demo
      </button>
    </div>
  );
}
