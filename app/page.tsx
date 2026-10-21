import { seedCases } from "@everstead/seed";
import { FIXED_DEMO_NOW, selectBoard, selectCaseProgress } from "@everstead/domain-core";

export default function Home() {
  const board = selectBoard(seedCases, FIXED_DEMO_NOW);

  return (
    <main className="shell">
      <header className="masthead">
        <div className="brand-mark" aria-hidden="true">E</div>
        <div>
          <p className="eyebrow">Everstead operations</p>
          <h1>Certificate &amp; Clearance Desk</h1>
        </div>
        <span className="demo-chip">Synthetic demo</span>
      </header>

      <section className="hero" aria-labelledby="workspace-title">
        <div>
          <p className="eyebrow">Operations workspace</p>
          <h2 id="workspace-title">A clear path from intake to release.</h2>
          <p>Coordinate evidence, review decisions, and release readiness across one shared case board. Everstead complements your workflow; it does not replace EDRS or your case system.</p>
        </div>
        <dl className="summary">
          <div><dt>Open cases</dt><dd>{seedCases.filter((item) => !item.archivedAt).length}</dd></div>
          <div><dt>Ready</dt><dd>{board.ready.length}</dd></div>
          <div><dt>Needs attention</dt><dd>{board.blocked.length + board.attention.length}</dd></div>
        </dl>
      </section>

      <section className="board" aria-label="Case board">
        {board.order.map((lane) => (
          <article className="lane" key={lane}>
            <header><h3>{board.labels[lane]}</h3><span>{board[lane].length}</span></header>
            <div className="cards">
              {board[lane].map((caseFile) => {
                const progress = selectCaseProgress(caseFile);
                return (
                  <div className="case-card" key={caseFile.id}>
                    <div className="case-meta"><span>{caseFile.reference}</span><span>{caseFile.priority}</span></div>
                    <h4>{caseFile.decedent.displayName}</h4>
                    <p>{caseFile.jurisdiction} · {caseFile.requestType}</p>
                    <div className="progress" aria-label={`${progress.percent}% complete`}>
                      <span style={{ width: `${progress.percent}%` }} />
                    </div>
                    <footer><span>{progress.approved}/{progress.total} tracks</span><span>Due {caseFile.dueAt.slice(5, 10)}</span></footer>
                  </div>
                );
              })}
              {board[lane].length === 0 && <p className="empty">No cases</p>}
            </div>
          </article>
        ))}
      </section>

      <footer className="disclaimer">Demonstration environment. All names, identifiers, and case details are fictional. EDRS labels indicate a source reference recorded by the demo, not verification by Everstead. Everstead does not replace EDRS or the case system of record.</footer>
    </main>
  );
}
