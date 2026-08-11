import type { LogicRule, QuestionLogic } from "./types";

/** Minimal answer lookup used to evaluate conditional logic: questionId -> raw answer value. */
export type AnswerLookup = Record<string, unknown>;

function coerceNumber(v: unknown): number | null {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function ruleMatches(rule: LogicRule, answers: AnswerLookup): boolean {
  const actual = answers[rule.questionId];
  switch (rule.operator) {
    case "equals":
      if (Array.isArray(actual)) return actual.map(String).includes(rule.value);
      return String(actual ?? "") === rule.value;
    case "not_equals":
      if (Array.isArray(actual)) return !actual.map(String).includes(rule.value);
      return String(actual ?? "") !== rule.value;
    case "includes":
      if (Array.isArray(actual)) return actual.map(String).includes(rule.value);
      return String(actual ?? "").includes(rule.value);
    case "greater_than": {
      const a = coerceNumber(actual);
      const b = coerceNumber(rule.value);
      return a !== null && b !== null && a > b;
    }
    case "less_than": {
      const a = coerceNumber(actual);
      const b = coerceNumber(rule.value);
      return a !== null && b !== null && a < b;
    }
    default:
      return false;
  }
}

/** A question with no logic (or empty rules) is always shown. All rules must pass (AND). */
export function isQuestionVisible(logic: QuestionLogic | null | undefined, answers: AnswerLookup): boolean {
  if (!logic || !logic.rules || logic.rules.length === 0) return true;
  return logic.rules.every((rule) => ruleMatches(rule, answers));
}

/** Given an ordered list of questions and current answers, compute the visible subset in order. */
export function visibleQuestions<T extends { id: string; logic: QuestionLogic | null }>(
  questions: T[],
  answers: AnswerLookup,
): T[] {
  return questions.filter((q) => isQuestionVisible(q.logic, answers));
}
