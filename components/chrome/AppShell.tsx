import Link from "next/link";
import type { ReactNode } from "react";
import { DemoControls } from "./DemoControls";
import { SyntheticBanner } from "./SyntheticBanner";
import styles from "./chrome.module.css";

const navItems = [
  { label: "Case board", href: "/demo/#case-board", icon: "board" },
  { label: "Desk summary", href: "/demo/#desk-summary", icon: "insights" },
  { label: "Ready queue", href: "/demo/#ready-lane", icon: "queue" },
  { label: "Released", href: "/demo/#released-lane", icon: "release" },
] as const;

function NavIcon({ name }: Readonly<{ name: (typeof navItems)[number]["icon"] }>) {
  if (name === "board") return <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="7" height="16" rx="1" /><rect x="14" y="4" width="7" height="10" rx="1" /></svg>;
  if (name === "queue") return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h11M4 18h8" /></svg>;
  if (name === "release") return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5 10 17l9-10M4 4h16v16H4z" /></svg>;
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19V9m7 10V5m7 14v-7" /></svg>;
}

export function AppShell({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className={styles.shell}>
      <a className={styles.skipLink} href="#main-content">Skip to main content</a>
      <div className={styles.bannerWrapper} data-demo-chrome><SyntheticBanner /></div>
      <header className={styles.topbar} data-demo-chrome>
        <Link className={styles.brand} href="/demo/" aria-label="Everstead demo home">
          <span className={styles.brandMark} aria-hidden="true">E</span>
          <span><strong>Everstead</strong><small>Certificate &amp; Clearance Desk</small></span>
        </Link>
        <DemoControls />
      </header>
      <div className={styles.workspace}>
        <aside className={styles.sidebar} data-demo-chrome>
          <nav aria-label="Workspace sections">
            {navItems.map((item) => (
              <Link href={item.href} key={item.label}>
                <NavIcon name={item.icon} />
                <span>{item.label}</span>
              </Link>
            ))}
          </nav>
          <div className={styles.systemBoundary}>
            <strong>Coordination layer</strong>
            <p>Source records remain in EDRS and the case system.</p>
          </div>
        </aside>
        <main className={styles.main} data-demo-main id="main-content">{children}</main>
      </div>
    </div>
  );
}
