import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./Secondary.module.css";

export function PageShell({ children }: { children: ReactNode }) {
  return (
    <div className={styles.page}>
      <nav className={styles.nav} aria-label="Primary navigation">
        <Link className={styles.brand} href="/"><span className={styles.brandMark} aria-hidden="true">E</span>Everstead</Link>
        <div className={styles.navLinks}>
          <Link href="/demo">Workspace</Link>
          <Link href="/architecture">Architecture</Link>
          <span className={styles.demoLabel}>Synthetic demo</span>
        </div>
      </nav>
      <main className={styles.main}>{children}</main>
      <footer className={styles.footer}>Demonstration environment. All names, identifiers, rule packs, events, and case details are fictional. Recorded source labels are not independent verification. Everstead does not replace EDRS or a case system of record.</footer>
    </div>
  );
}

const demoLinks = [
  ["Case board", "/demo"],
  ["Final check", "/demo/retort"],
  ["Requester preview", "/demo/informant/preview"],
  ["Rules", "/demo/rules"],
  ["Controls", "/demo/settings"],
  ["Downtime", "/demo/downtime"],
] as const;

/** Content-only wrapper for routes already rendered inside the shared /demo shell. */
export function DemoSurface({ children }: { children: ReactNode }) {
  return (
    <div className={styles.demoSurface}>
      {children}
      <p className={styles.inlineBoundary}>Synthetic demonstration. Recorded source labels are not independent verification, and no action on these pages changes an official record.</p>
    </div>
  );
}

export function DemoSubnav() {
  return <nav className={styles.subnav} aria-label="Demo sections">{demoLinks.map(([label, href]) => <Link href={href} key={href}>{label}</Link>)}</nav>;
}

export function PageIntro({ eyebrow, title, description, flag = "Synthetic demonstration" }: { eyebrow: string; title: string; description: string; flag?: string }) {
  return (
    <header className={styles.pageIntro}>
      <div><span className={styles.flag}>{flag}</span><p className={styles.eyebrow}>{eyebrow}</p><h1>{title}</h1></div>
      <p>{description}</p>
    </header>
  );
}

export { styles };
