import {
  selectCaseNextAction,
  selectCaseProgress,
  selectLaneReason,
  type CaseFile,
} from "@everstead/domain-core";
import Link from "next/link";
import styles from "./board.module.css";

const requestLabels: Record<CaseFile["requestType"], string> = {
  certificate: "Certificate",
  clearance: "Clearance",
  certificate_and_clearance: "Certificate + clearance",
};

function formatDueDate(value: string, now: string) {
  const due = new Date(value);
  const dueTime = Date.parse(value);
  const nowTime = Date.parse(now);
  const overdue = dueTime < nowTime;
  const hours = overdue
    ? Math.max(1, Math.ceil((nowTime - dueTime) / 3_600_000))
    : Math.max(1, Math.ceil((dueTime - nowTime) / 3_600_000));
  const distance = hours < 48 ? `${hours}h` : `${Math.floor(hours / 24)}d`;
  const date = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "America/New_York" }).format(due);
  return overdue ? `${date} · ${distance} overdue` : `${date} · ${distance} left`;
}

export function CaseCard({ caseFile, now }: Readonly<{ caseFile: CaseFile; now: string }>) {
  const progress = selectCaseProgress(caseFile);
  const reason = selectLaneReason(caseFile, now);
  const action = selectCaseNextAction(caseFile, now);

  return (
    <article className={styles.caseCard} aria-labelledby={`case-${caseFile.id}`}>
      <div className={styles.cardTopline}>
        <span className={styles.reference}>{caseFile.reference}</span>
        {caseFile.priority === "expedited" && <span className={styles.priority}>Expedited</span>}
      </div>
      <h3 id={`case-${caseFile.id}`}><Link href={`/demo/case/${caseFile.id}`}>{caseFile.decedent.displayName}</Link></h3>
      <p className={styles.caseDetails}>{caseFile.jurisdiction}<span aria-hidden="true">·</span>{requestLabels[caseFile.requestType]}</p>

      <div className={styles.progressHeader}>
        <span>Track progress</span>
        <strong>{progress.approved}/{progress.total}</strong>
      </div>
      <div className={styles.progress} role="progressbar" aria-label={`${caseFile.reference} track progress`} aria-valuenow={progress.approved} aria-valuemin={0} aria-valuemax={progress.total}>
        <span style={{ width: `${progress.percent}%` }} />
      </div>

      <dl className={styles.reason}>
        <div><dt>Why it’s here</dt><dd>{reason.summary}</dd></div>
        <div><dt>Next action</dt><dd>{action}</dd></div>
      </dl>

      <footer>
        <span className={styles.owner}>
          <span aria-hidden="true">{caseFile.ownerId ? "DC" : "—"}</span>
          {caseFile.ownerId === "demo-coordinator" ? "Demo coordinator" : caseFile.ownerId ?? "Unassigned"}
        </span>
        <time dateTime={caseFile.dueAt}>{formatDueDate(caseFile.dueAt, now)}</time>
      </footer>
    </article>
  );
}
