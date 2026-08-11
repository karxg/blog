/**
 * Question type registry.
 *
 * Every question type implements the same predictable interface so the
 * renderer, validator, and serializer never need a giant hard-coded
 * conditional. Adding a new question type later means adding one entry
 * here (plus a React component for rendering) — nothing else changes.
 */
import type { QuestionType } from "./types";

export interface AnswerValue {
  valueText: string | null;
  valueNumber: number | null;
  valueJson: unknown | null;
}

export interface ValidationResult {
  valid: boolean;
  message?: string;
}

export interface QuestionTypeDef {
  type: QuestionType;
  label: string;
  /** Can this question type be skipped even when marked required (e.g. statement screens)? */
  isAnswerable: boolean;
  defaultConfig: Record<string, unknown>;
  /** Validate a raw client-submitted value against the question's config. */
  validate(rawValue: unknown, config: Record<string, unknown>, required: boolean): ValidationResult;
  /** Turn a validated raw value into the normalized storage shape (value_text/value_number/value_json). */
  serialize(rawValue: unknown): AnswerValue;
  /** Turn a stored answer back into a human-readable string for exports/response detail. */
  display(answer: AnswerValue, config: Record<string, unknown>): string;
}

function isEmpty(v: unknown): boolean {
  return v === undefined || v === null || (typeof v === "string" && v.trim() === "");
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ratingType: QuestionTypeDef = {
  type: "rating",
  label: "Rating",
  isAnswerable: true,
  defaultConfig: { scale: 5, style: "numbers" },
  validate(rawValue, config, required) {
    if (isEmpty(rawValue)) return required ? { valid: false, message: "Please select a rating." } : { valid: true };
    const n = Number(rawValue);
    const scale = Number((config as { scale?: number }).scale ?? 5);
    if (!Number.isFinite(n) || n < 1 || n > scale) return { valid: false, message: `Choose a rating between 1 and ${scale}.` };
    return { valid: true };
  },
  serialize(rawValue) {
    return { valueText: null, valueNumber: isEmpty(rawValue) ? null : Number(rawValue), valueJson: null };
  },
  display(answer, config) {
    if (answer.valueNumber === null) return "—";
    const scale = Number((config as { scale?: number }).scale ?? 5);
    return `${answer.valueNumber} / ${scale}`;
  },
};

const multipleChoiceType: QuestionTypeDef = {
  type: "multiple_choice",
  label: "Multiple Choice",
  isAnswerable: true,
  defaultConfig: { options: [{ id: "opt_1", label: "Option 1" }, { id: "opt_2", label: "Option 2" }], allowMultiple: false },
  validate(rawValue, config, required) {
    const allowMultiple = Boolean((config as { allowMultiple?: boolean }).allowMultiple);
    const options = ((config as { options?: { id: string }[] }).options ?? []).map((o) => o.id);
    if (allowMultiple) {
      const arr = Array.isArray(rawValue) ? rawValue : isEmpty(rawValue) ? [] : [rawValue];
      if (required && arr.length === 0) return { valid: false, message: "Please select at least one option." };
      if (arr.some((v) => !options.includes(String(v)))) return { valid: false, message: "Invalid selection." };
      return { valid: true };
    }
    if (isEmpty(rawValue)) return required ? { valid: false, message: "Please select an option." } : { valid: true };
    if (!options.includes(String(rawValue))) return { valid: false, message: "Invalid selection." };
    return { valid: true };
  },
  serialize(rawValue) {
    if (Array.isArray(rawValue)) return { valueText: null, valueNumber: null, valueJson: rawValue };
    return { valueText: isEmpty(rawValue) ? null : String(rawValue), valueNumber: null, valueJson: null };
  },
  display(answer, config) {
    const options = (config as { options?: { id: string; label: string }[] }).options ?? [];
    const labelFor = (id: string) => options.find((o) => o.id === id)?.label ?? id;
    if (answer.valueJson && Array.isArray(answer.valueJson)) {
      return (answer.valueJson as string[]).map(labelFor).join(", ") || "—";
    }
    return answer.valueText ? labelFor(answer.valueText) : "—";
  },
};

const yesNoType: QuestionTypeDef = {
  type: "yes_no",
  label: "Yes / No",
  isAnswerable: true,
  defaultConfig: {},
  validate(rawValue, _config, required) {
    if (isEmpty(rawValue)) return required ? { valid: false, message: "Please choose yes or no." } : { valid: true };
    if (rawValue !== "yes" && rawValue !== "no") return { valid: false, message: "Invalid answer." };
    return { valid: true };
  },
  serialize(rawValue) {
    return { valueText: isEmpty(rawValue) ? null : String(rawValue), valueNumber: null, valueJson: null };
  },
  display(answer) {
    if (answer.valueText === "yes") return "Yes";
    if (answer.valueText === "no") return "No";
    return "—";
  },
};

const npsType: QuestionTypeDef = {
  type: "nps",
  label: "NPS",
  isAnswerable: true,
  defaultConfig: {},
  validate(rawValue, _config, required) {
    if (isEmpty(rawValue)) return required ? { valid: false, message: "Please pick a score." } : { valid: true };
    const n = Number(rawValue);
    if (!Number.isFinite(n) || n < 0 || n > 10) return { valid: false, message: "Score must be between 0 and 10." };
    return { valid: true };
  },
  serialize(rawValue) {
    return { valueText: null, valueNumber: isEmpty(rawValue) ? null : Number(rawValue), valueJson: null };
  },
  display(answer) {
    return answer.valueNumber === null ? "—" : `${answer.valueNumber} / 10`;
  },
};

function textType(type: "short_text" | "long_text", label: string): QuestionTypeDef {
  return {
    type,
    label,
    isAnswerable: true,
    defaultConfig: { maxLength: type === "short_text" ? 200 : 2000 },
    validate(rawValue, config, required) {
      const str = isEmpty(rawValue) ? "" : String(rawValue);
      if (str === "") return required ? { valid: false, message: "This field is required." } : { valid: true };
      const min = (config as { minLength?: number }).minLength;
      const max = (config as { maxLength?: number }).maxLength ?? (type === "short_text" ? 500 : 5000);
      if (min && str.length < min) return { valid: false, message: `Please write at least ${min} characters.` };
      if (str.length > max) return { valid: false, message: `Please keep it under ${max} characters.` };
      return { valid: true };
    },
    serialize(rawValue) {
      return { valueText: isEmpty(rawValue) ? null : String(rawValue).trim(), valueNumber: null, valueJson: null };
    },
    display(answer) {
      return answer.valueText || "—";
    },
  };
}

const emailType: QuestionTypeDef = {
  type: "email",
  label: "Email",
  isAnswerable: true,
  defaultConfig: {},
  validate(rawValue, _config, required) {
    const str = isEmpty(rawValue) ? "" : String(rawValue).trim();
    if (str === "") return required ? { valid: false, message: "Please enter your email." } : { valid: true };
    if (!EMAIL_RE.test(str)) return { valid: false, message: "Please enter a valid email address." };
    if (str.length > 254) return { valid: false, message: "Email is too long." };
    return { valid: true };
  },
  serialize(rawValue) {
    return { valueText: isEmpty(rawValue) ? null : String(rawValue).trim().toLowerCase(), valueNumber: null, valueJson: null };
  },
  display(answer) {
    return answer.valueText || "—";
  },
};

const numberType: QuestionTypeDef = {
  type: "number",
  label: "Number",
  isAnswerable: true,
  defaultConfig: {},
  validate(rawValue, config, required) {
    if (isEmpty(rawValue)) return required ? { valid: false, message: "Please enter a number." } : { valid: true };
    const n = Number(rawValue);
    if (!Number.isFinite(n)) return { valid: false, message: "Please enter a valid number." };
    const { min, max } = config as { min?: number; max?: number };
    if (min !== undefined && n < min) return { valid: false, message: `Must be at least ${min}.` };
    if (max !== undefined && n > max) return { valid: false, message: `Must be at most ${max}.` };
    return { valid: true };
  },
  serialize(rawValue) {
    return { valueText: null, valueNumber: isEmpty(rawValue) ? null : Number(rawValue), valueJson: null };
  },
  display(answer) {
    return answer.valueNumber === null ? "—" : String(answer.valueNumber);
  },
};

const sliderType: QuestionTypeDef = {
  type: "slider",
  label: "Slider",
  isAnswerable: true,
  defaultConfig: { min: 0, max: 10, step: 1 },
  validate(rawValue, config, required) {
    if (isEmpty(rawValue)) return required ? { valid: false, message: "Please choose a value." } : { valid: true };
    const n = Number(rawValue);
    const { min = 0, max = 10 } = config as { min?: number; max?: number };
    if (!Number.isFinite(n) || n < min || n > max) return { valid: false, message: `Must be between ${min} and ${max}.` };
    return { valid: true };
  },
  serialize(rawValue) {
    return { valueText: null, valueNumber: isEmpty(rawValue) ? null : Number(rawValue), valueJson: null };
  },
  display(answer) {
    return answer.valueNumber === null ? "—" : String(answer.valueNumber);
  },
};

const dateType: QuestionTypeDef = {
  type: "date",
  label: "Date",
  isAnswerable: true,
  defaultConfig: {},
  validate(rawValue, _config, required) {
    const str = isEmpty(rawValue) ? "" : String(rawValue);
    if (str === "") return required ? { valid: false, message: "Please select a date." } : { valid: true };
    if (Number.isNaN(Date.parse(str))) return { valid: false, message: "Please enter a valid date." };
    return { valid: true };
  },
  serialize(rawValue) {
    return { valueText: isEmpty(rawValue) ? null : String(rawValue), valueNumber: null, valueJson: null };
  },
  display(answer) {
    return answer.valueText || "—";
  },
};

const statementType: QuestionTypeDef = {
  type: "statement",
  label: "Statement",
  isAnswerable: false,
  defaultConfig: {},
  validate() {
    return { valid: true };
  },
  serialize() {
    return { valueText: null, valueNumber: null, valueJson: null };
  },
  display() {
    return "—";
  },
};

export const QUESTION_TYPES: Record<QuestionType, QuestionTypeDef> = {
  rating: ratingType,
  multiple_choice: multipleChoiceType,
  yes_no: yesNoType,
  nps: npsType,
  short_text: textType("short_text", "Short Text"),
  long_text: textType("long_text", "Long Text"),
  email: emailType,
  number: numberType,
  slider: sliderType,
  date: dateType,
  statement: statementType,
};

export function getQuestionTypeDef(type: QuestionType): QuestionTypeDef {
  const def = QUESTION_TYPES[type];
  if (!def) throw new Error(`Unknown question type: ${type}`);
  return def;
}

export const QUESTION_TYPE_ORDER: QuestionType[] = [
  "short_text",
  "long_text",
  "multiple_choice",
  "rating",
  "yes_no",
  "nps",
  "email",
  "number",
  "slider",
  "date",
  "statement",
];
