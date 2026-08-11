import { z } from "zod";
import { QUESTION_TYPE_ORDER } from "./questionTypes";
import type { QuestionType } from "./types";

/** Slugs: lowercase letters, numbers, hyphens. 3-80 chars. No leading/trailing hyphen. */
export const slugSchema = z
  .string()
  .min(3, "Slug must be at least 3 characters.")
  .max(80, "Slug must be under 80 characters.")
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers, and hyphens only.");

export const emailSchema = z.string().trim().min(3).max(254).email("Enter a valid email address.");

export const passwordSchema = z
  .string()
  .min(10, "Password must be at least 10 characters.")
  .max(200, "Password is too long.");

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required.").max(200),
});

// Derived from QUESTION_TYPE_ORDER (the registry's own enumeration) rather than a second
// hand-maintained list — a new type only needs adding in one place now. (This schema used
// to drift out of sync with the registry, silently 400-ing every request for a new type.)
export const questionTypeSchema = z.enum(QUESTION_TYPE_ORDER as [QuestionType, ...QuestionType[]]);

export const logicRuleSchema = z.object({
  questionId: z.string().min(1),
  operator: z.enum(["equals", "not_equals", "includes", "greater_than", "less_than"]),
  value: z.string().max(500),
});

export const questionLogicSchema = z.object({
  rules: z.array(logicRuleSchema).max(10).optional(),
});

export const createProjectSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(120, "Name is too long."),
  templateId: z.string().max(60).optional(),
});

export const updateProjectSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  publicTitle: z.string().trim().min(1).max(200).optional(),
  publicDescription: z.string().trim().max(2000).nullable().optional(),
  slug: slugSchema.optional(),
  status: z.enum(["draft", "published", "paused", "archived"]).optional(),
  theme: z.record(z.unknown()).optional(),
  settings: z.record(z.unknown()).optional(),
});

export const createQuestionSchema = z.object({
  type: questionTypeSchema,
  title: z.string().trim().min(1, "Question text is required.").max(500),
  description: z.string().trim().max(1000).nullable().optional(),
  required: z.boolean().optional(),
  config: z.record(z.unknown()).optional(),
  logic: questionLogicSchema.nullable().optional(),
  internalNotes: z.string().trim().max(2000).nullable().optional(),
});

export const updateQuestionSchema = createQuestionSchema.partial();

export const reorderQuestionsSchema = z.object({
  order: z.array(z.string()).min(1).max(500),
});

export const MAX_ANSWER_TEXT_LENGTH = 10_000;

export const submitAnswerSchema = z.object({
  questionId: z.string().min(1),
  value: z.unknown(),
  /** Honeypot field — must stay empty. Bots that fill every field trip this. */
  website: z.string().max(0).optional(),
  turnstileToken: z.string().max(4000).optional(),
});

/** Hidden-field / UTM capture allowlist — anything else is silently dropped server-side, never rejected
 * (a malformed metadata blob should never block a respondent from starting the form). */
export const METADATA_KEY_PATTERN = /^(utm_[a-z_]+|hidden_[a-zA-Z0-9_]+)$/;

export const startResponseSchema = z.object({
  turnstileToken: z.string().max(4000).optional(),
  website: z.string().max(0).optional(),
  metadata: z.record(z.string(), z.string().max(500)).optional(),
});

/** Keep only allowlisted keys, capped, so a crafted request can't smuggle an unbounded blob into metadata_json. */
export function sanitizeMetadata(metadata: Record<string, string> | undefined): Record<string, string> | null {
  if (!metadata) return null;
  const entries = Object.entries(metadata)
    .filter(([key]) => METADATA_KEY_PATTERN.test(key))
    .slice(0, 20);
  return entries.length > 0 ? Object.fromEntries(entries) : null;
}

export type LoginInput = z.infer<typeof loginSchema>;
export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
export type CreateQuestionInput = z.infer<typeof createQuestionSchema>;
export type UpdateQuestionInput = z.infer<typeof updateQuestionSchema>;
export type SubmitAnswerInput = z.infer<typeof submitAnswerSchema>;
