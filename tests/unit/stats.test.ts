import { describe, it, expect } from "vitest";
import { calculateNps, calculateRatingStats, calculateChoiceStats, calculateDropoff } from "@shared/stats";

describe("calculateNps", () => {
  it("returns zeroed result for no responses", () => {
    expect(calculateNps([])).toEqual({ score: 0, promoters: 0, passives: 0, detractors: 0, total: 0 });
  });

  it("classifies promoters (9-10), passives (7-8), detractors (0-6)", () => {
    const result = calculateNps([10, 9, 8, 7, 6, 5, 0]);
    expect(result.promoters).toBe(2);
    expect(result.passives).toBe(2);
    expect(result.detractors).toBe(3);
    expect(result.total).toBe(7);
  });

  it("computes score as (promoters - detractors) / total * 100", () => {
    expect(calculateNps([10, 9]).score).toBe(100);
    expect(calculateNps([0, 1]).score).toBe(-100);
    expect(calculateNps([10, 0]).score).toBe(0);
  });
});

describe("calculateRatingStats", () => {
  it("returns zeroed result for no responses", () => {
    const result = calculateRatingStats([], 5);
    expect(result.count).toBe(0);
    expect(result.average).toBe(0);
    expect(Object.keys(result.distribution)).toHaveLength(5);
  });

  it("computes average and median correctly", () => {
    const result = calculateRatingStats([1, 2, 3, 4, 5], 5);
    expect(result.average).toBe(3);
    expect(result.median).toBe(3);
    expect(result.count).toBe(5);
  });

  it("computes median as average of two middle values for even counts", () => {
    const result = calculateRatingStats([1, 2, 3, 4], 5);
    expect(result.median).toBe(2.5);
  });

  it("builds a full distribution across the scale, including zero counts", () => {
    const result = calculateRatingStats([5, 5, 1], 5);
    expect(result.distribution).toEqual({ 1: 1, 2: 0, 3: 0, 4: 0, 5: 2 });
  });
});

describe("calculateChoiceStats", () => {
  const options = [
    { id: "a", label: "Content" },
    { id: "b", label: "Speaker" },
  ];

  it("counts selections per option and computes percentage of respondents", () => {
    const result = calculateChoiceStats([["a"], ["a"], ["b"]], options);
    expect(result.find((r) => r.optionId === "a")?.count).toBe(2);
    expect(result.find((r) => r.optionId === "a")?.percentage).toBeCloseTo(66.7, 1);
  });

  it("includes options with zero selections", () => {
    const result = calculateChoiceStats([["a"]], options);
    expect(result.find((r) => r.optionId === "b")?.count).toBe(0);
  });
});

describe("calculateDropoff", () => {
  it("computes dropoff as reached minus answered, floored at zero", () => {
    const result = calculateDropoff([
      { questionId: "q1", position: 0, reached: 100, answered: 91 },
      { questionId: "q2", position: 1, reached: 91, answered: 91 },
    ]);
    expect(result[0].dropoff).toBe(9);
    expect(result[1].dropoff).toBe(0);
  });
});
