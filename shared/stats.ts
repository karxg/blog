/** Pure statistics helpers used by both the analytics API and any client-side preview. */

export interface NpsResult {
  score: number;
  promoters: number;
  passives: number;
  detractors: number;
  total: number;
}

export function calculateNps(scores: number[]): NpsResult {
  const total = scores.length;
  if (total === 0) return { score: 0, promoters: 0, passives: 0, detractors: 0, total: 0 };
  let promoters = 0;
  let passives = 0;
  let detractors = 0;
  for (const s of scores) {
    if (s >= 9) promoters++;
    else if (s >= 7) passives++;
    else detractors++;
  }
  const score = Math.round(((promoters - detractors) / total) * 100);
  return { score, promoters, passives, detractors, total };
}

export interface RatingStats {
  average: number;
  median: number;
  count: number;
  distribution: Record<number, number>;
}

export function calculateRatingStats(values: number[], scale: number): RatingStats {
  const distribution: Record<number, number> = {};
  for (let i = 1; i <= scale; i++) distribution[i] = 0;
  if (values.length === 0) return { average: 0, median: 0, count: 0, distribution };
  const sorted = [...values].sort((a, b) => a - b);
  for (const v of values) {
    if (distribution[v] !== undefined) distribution[v]++;
  }
  const sum = values.reduce((a, b) => a + b, 0);
  const average = Math.round((sum / values.length) * 100) / 100;
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 === 0 ? ((sorted[mid - 1] as number) + (sorted[mid] as number)) / 2 : (sorted[mid] as number);
  return { average, median, count: values.length, distribution };
}

export interface ChoiceStats {
  optionId: string;
  label: string;
  count: number;
  percentage: number;
}

export function calculateChoiceStats(
  selections: string[][],
  options: { id: string; label: string }[],
): ChoiceStats[] {
  const counts = new Map<string, number>();
  for (const opt of options) counts.set(opt.id, 0);
  let totalSelections = 0;
  for (const selection of selections) {
    for (const optId of selection) {
      counts.set(optId, (counts.get(optId) ?? 0) + 1);
      totalSelections++;
    }
  }
  return options.map((opt) => {
    const count = counts.get(opt.id) ?? 0;
    return {
      optionId: opt.id,
      label: opt.label,
      count,
      percentage: totalSelections === 0 ? 0 : Math.round((count / selections.length) * 1000) / 10,
    };
  });
}

export interface DropoffPoint {
  questionId: string;
  position: number;
  reached: number;
  answered: number;
  dropoff: number;
}

/**
 * Given the number of responses that reached each question (in order) and the
 * number that answered it, compute drop-off at each step.
 */
export function calculateDropoff(
  steps: { questionId: string; position: number; reached: number; answered: number }[],
): DropoffPoint[] {
  return steps.map((step) => ({
    ...step,
    dropoff: Math.max(0, step.reached - step.answered),
  }));
}
