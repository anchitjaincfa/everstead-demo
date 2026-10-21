"use client";

import {
  selectBoard,
  selectCasesForPersona,
  type BoardLane,
  type CaseFile,
} from "@everstead/domain-core";
import { useEffect, useMemo, useRef, useState } from "react";
import { useDemo } from "@/components/demo/DemoProvider";
import { CaseCard } from "./CaseCard";
import styles from "./board.module.css";

type PriorityFilter = "all" | CaseFile["priority"];
type DueFilter = "all" | "overdue" | "upcoming";

const laneDescriptions: Record<BoardLane, string> = {
  blocked: "Exceptions stopping release",
  attention: "Time-sensitive or incomplete",
  review: "Evidence awaiting a decision",
  ready: "Approved or waived; no blockers",
  released: "Issued against current inputs",
};

function matchesDue(caseFile: CaseFile, now: string, due: DueFilter) {
  if (due === "all") return true;
  const isOverdue = Date.parse(caseFile.dueAt) < Date.parse(now);
  return due === "overdue" ? isOverdue : !isOverdue;
}

export function BoardWorkspace() {
  const { cases, now, persona, personaLabel, resetVersion } = useDemo();
  const [query, setQuery] = useState("");
  const [priority, setPriority] = useState<PriorityFilter>("all");
  const [jurisdiction, setJurisdiction] = useState("all");
  const [due, setDue] = useState<DueFilter>("all");
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLocaleLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }
    }
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);

  useEffect(() => {
    setQuery("");
    setPriority("all");
    setJurisdiction("all");
    setDue("all");
  }, [resetVersion]);

  const personaCases = useMemo(() => {
    const actorId = persona === "requester"
      ? cases.find((item) => item.id === "case-001")?.informant.externalRef
      : "demo-coordinator";
    return selectCasesForPersona(cases, persona, actorId);
  }, [cases, persona]);

  const jurisdictions = useMemo(() => Array.from(new Set(personaCases.map((item) => item.jurisdiction))).sort(), [personaCases]);

  useEffect(() => {
    if (jurisdiction !== "all" && !jurisdictions.includes(jurisdiction)) setJurisdiction("all");
  }, [jurisdiction, jurisdictions]);

  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return personaCases.filter((caseFile) => {
      const searchable = `${caseFile.reference} ${caseFile.decedent.displayName} ${caseFile.jurisdiction}`.toLocaleLowerCase();
      return (!normalizedQuery || searchable.includes(normalizedQuery))
        && (priority === "all" || caseFile.priority === priority)
        && (jurisdiction === "all" || caseFile.jurisdiction === jurisdiction)
        && matchesDue(caseFile, now, due);
    });
  }, [due, jurisdiction, now, personaCases, priority, query]);

  const board = useMemo(() => selectBoard(filtered, now), [filtered, now]);
  const fullBoard = useMemo(() => selectBoard(personaCases, now), [now, personaCases]);
  const openCount = personaCases.filter((item) => !item.archivedAt).length;
  const attentionCount = fullBoard.blocked.length + fullBoard.attention.length;
  const hasFilters = Boolean(query || priority !== "all" || jurisdiction !== "all" || due !== "all");

  function clearFilters() {
    setQuery("");
    setPriority("all");
    setJurisdiction("all");
    setDue("all");
  }

  return (
    <div className={styles.workspace}>
      <header className={styles.pageHeader}>
        <div>
          <p className={styles.eyebrow}>Operations workspace</p>
          <h1>Case board</h1>
          <p>A shared view of blockers, review, and release readiness for <strong>{personaLabel.toLocaleLowerCase()}</strong>.</p>
        </div>
        <button className={styles.newCase} type="button" aria-label="New case is unavailable in this demonstration" disabled>
          <span aria-hidden="true">+</span> New case
        </button>
      </header>

      <section className={styles.summary} id="desk-summary" aria-label="Desk summary" tabIndex={-1}>
        <div><span>Open cases</span><strong>{openCount}</strong><small>Active workload</small></div>
        <div><span>Blocked + attention</span><strong>{attentionCount}</strong><small>Cases needing operator action</small></div>
        <div><span>Ready to release</span><strong>{fullBoard.ready.length}</strong><small>Across all active cases</small></div>
        <div><span>Released</span><strong>{fullBoard.released.length}</strong><small>Current snapshots</small></div>
      </section>

      <section className={styles.filterPanel} aria-label="Case board filters">
        <label className={styles.search}>
          <span className={styles.visuallyHidden}>Search cases</span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4 4" /></svg>
          <input ref={searchRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search reference, name, or jurisdiction" type="search" />
          <kbd aria-hidden="true">⌘/Ctrl K</kbd>
        </label>
        <label><span className={styles.visuallyHidden}>Priority</span><select value={priority} onChange={(event) => setPriority(event.target.value as PriorityFilter)}><option value="all">All priorities</option><option value="expedited">Expedited</option><option value="standard">Standard</option></select></label>
        <label><span className={styles.visuallyHidden}>Jurisdiction</span><select value={jurisdiction} onChange={(event) => setJurisdiction(event.target.value)}><option value="all">All jurisdictions</option>{jurisdictions.map((item) => <option value={item} key={item}>{item}</option>)}</select></label>
        <label><span className={styles.visuallyHidden}>Due status</span><select value={due} onChange={(event) => setDue(event.target.value as DueFilter)}><option value="all">Any due date</option><option value="overdue">Overdue</option><option value="upcoming">Upcoming</option></select></label>
        {hasFilters && <button className={styles.clearButton} type="button" onClick={clearFilters}>Clear</button>}
        <span className={styles.resultCount} aria-live="polite">{filtered.filter((item) => !item.archivedAt).length} shown</span>
      </section>

      <section className={styles.board} id="case-board" aria-label="Cases grouped by workflow status" tabIndex={0}>
        {board.order.map((lane) => (
          <section className={styles.lane} id={`${lane}-lane`} key={lane} aria-labelledby={`${lane}-heading`} tabIndex={-1}>
            <header>
              <div><h2 id={`${lane}-heading`}>{board.labels[lane]}</h2><p>{laneDescriptions[lane]}</p></div>
              <span className={styles.laneCount}>{board[lane].length}<span className={styles.visuallyHidden}> cases</span></span>
            </header>
            <div className={styles.cards}>
              {board[lane].map((caseFile) => <CaseCard caseFile={caseFile} now={now} key={caseFile.id} />)}
              {board[lane].length === 0 && <div className={styles.empty}><span aria-hidden="true">—</span><p>No cases in this lane</p></div>}
            </div>
          </section>
        ))}
      </section>

      <footer className={styles.disclaimer}>Everstead coordinates recorded workflow state. It does not verify source material or replace EDRS or the case system of record.</footer>
    </div>
  );
}
