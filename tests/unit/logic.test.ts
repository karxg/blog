import { describe, it, expect } from "vitest";
import { isQuestionVisible, visibleQuestions } from "@shared/logic";

describe("isQuestionVisible", () => {
  it("is always visible when there are no rules", () => {
    expect(isQuestionVisible(null, {})).toBe(true);
    expect(isQuestionVisible({ rules: [] }, {})).toBe(true);
  });

  it("evaluates 'equals' against a prior answer", () => {
    const logic = { rules: [{ questionId: "q1", operator: "equals" as const, value: "yes" }] };
    expect(isQuestionVisible(logic, { q1: "yes" })).toBe(true);
    expect(isQuestionVisible(logic, { q1: "no" })).toBe(false);
  });

  it("evaluates 'not_equals'", () => {
    const logic = { rules: [{ questionId: "q1", operator: "not_equals" as const, value: "yes" }] };
    expect(isQuestionVisible(logic, { q1: "no" })).toBe(true);
    expect(isQuestionVisible(logic, { q1: "yes" })).toBe(false);
  });

  it("evaluates 'includes' against multi-select array answers", () => {
    const logic = { rules: [{ questionId: "q1", operator: "includes" as const, value: "b" }] };
    expect(isQuestionVisible(logic, { q1: ["a", "b"] })).toBe(true);
    expect(isQuestionVisible(logic, { q1: ["a"] })).toBe(false);
  });

  it("evaluates numeric comparisons", () => {
    const gt = { rules: [{ questionId: "q1", operator: "greater_than" as const, value: "5" }] };
    expect(isQuestionVisible(gt, { q1: 8 })).toBe(true);
    expect(isQuestionVisible(gt, { q1: 3 })).toBe(false);
  });

  it("requires ALL rules to pass (AND)", () => {
    const logic = {
      rules: [
        { questionId: "q1", operator: "equals" as const, value: "yes" },
        { questionId: "q2", operator: "greater_than" as const, value: "3" },
      ],
    };
    expect(isQuestionVisible(logic, { q1: "yes", q2: 5 })).toBe(true);
    expect(isQuestionVisible(logic, { q1: "yes", q2: 1 })).toBe(false);
  });
});

describe("visibleQuestions", () => {
  it("filters out questions whose logic doesn't pass", () => {
    const questions = [
      { id: "q1", logic: null },
      { id: "q2", logic: { rules: [{ questionId: "q1", operator: "equals" as const, value: "yes" }] } },
      { id: "q3", logic: { rules: [{ questionId: "q1", operator: "equals" as const, value: "no" }] } },
    ];
    const result = visibleQuestions(questions, { q1: "yes" });
    expect(result.map((q) => q.id)).toEqual(["q1", "q2"]);
  });
});
