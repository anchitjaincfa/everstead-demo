"use client";

import type { ReactNode } from "react";
import { DemoControls } from "./DemoControls";
import { SyntheticBanner } from "./SyntheticBanner";
import styles from "./chrome.module.css";

const navItems = [
  { label: "Case board", href: "#case-board", icon: "board" },
  { label: "My queue", href: "#case-board", icon: "queue" },
  { label: "Release desk", href: "#ready-lane", icon: "release" },
  { label: "Insights", href: "#desk-summary", icon: "insights" },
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
      <a className={styles.skipLink} href="#main-content">Skip to case board</a>
      <SyntheticBanner />
      <header className={styles.topbar}>
        <a className={styles.brand} href="#main-content" aria-label="Everstead home">
          <span className={styles.brandMark} aria-hidden="true">E</span>
          <span><strong>Everstead</strong><small>Certificate &amp; Clearance Desk</small></span>
        </a>
        <DemoControls />
      </header>
      <div className={styles.workspace}>
        <aside className={styles.sidebar} aria-label="Primary navigation">
          <nav>
            {navItems.map((item, index) => (
              <a className={index === 0 ? styles.activeNav : undefined} href={item.href} key={item.label} aria-current={index === 0 ? "page" : undefined}>
                <NavIcon name={item.icon} />
                <span>{item.label}</span>
              </a>
            ))}
          </nav>
          <div className={styles.systemBoundary}>
            <strong>Coordination layer</strong>
            <p>Source records remain in EDRS and the case system.</p>
          </div>
        </aside>
        <main className={styles.main} id="main-content">{children}</main>
      </div>
    </div>
  );
}
