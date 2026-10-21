import styles from "./chrome.module.css";

export function SyntheticBanner() {
  return (
    <div className={styles.syntheticBanner} role="status">
      <span className={styles.bannerDot} aria-hidden="true" />
      <strong>Synthetic demonstration</strong>
      <span>All people, records, and identifiers shown here are fictional.</span>
    </div>
  );
}
