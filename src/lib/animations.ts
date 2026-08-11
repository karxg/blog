/**
 * Centralized animation system (PRD section 48). Keep durations here so the
 * whole app moves at one consistent, calm pace instead of every component
 * picking its own number.
 */
export const DURATION = {
  fast: 150,
  base: 220,
  slow: 300,
  /** Selection-confirm pause before auto-advancing to the next question. Long
   *  enough to see the pick land and change your mind; short enough to still
   *  feel snappy. */
  selectConfirm: 550,
} as const;

export const EASE = {
  standard: "cubic-bezier(0.4, 0, 0.2, 1)",
  decelerate: "cubic-bezier(0.16, 1, 0.3, 1)",
} as const;
