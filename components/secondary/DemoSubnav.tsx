"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./Secondary.module.css";

const demoLinks = [
  ["Overview", "/"],
  ["Case board", "/demo"],
  ["Final check", "/demo/retort"],
  ["Requester preview", "/demo/informant/preview"],
  ["Rules", "/demo/rules"],
  ["Controls", "/demo/settings"],
  ["Downtime", "/demo/downtime"],
  ["Architecture", "/architecture"],
] as const;

export function DemoSubnav() {
  const pathname = usePathname().replace(/\/$/, "") || "/";
  return <nav className={styles.subnav} data-demo-chrome aria-label="Demo sections">{demoLinks.map(([label, href]) => {
    const normalizedHref = href.replace(/\/$/, "") || "/";
    return <Link aria-current={pathname === normalizedHref ? "page" : undefined} href={href} key={href}>{label}</Link>;
  })}</nav>;
}
