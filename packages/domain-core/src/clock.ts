/** The single deterministic clock used by demos, seeds, selectors, and tests. */
export const FIXED_DEMO_NOW = "2026-11-02T14:00:00Z";

export type Clock = () => string;

export const fixedDemoClock: Clock = () => FIXED_DEMO_NOW;
