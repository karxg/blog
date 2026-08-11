/**
 * Core domain types shared between the Worker API and the frontend.
 * Keep this file framework-agnostic (no React, no Hono, no DOM).
 */

export type ProjectStatus = "draft" | "published" | "paused" | "archived";

export type QuestionType =
  | "rating"
  | "multiple_choice"
  | "yes_no"
  | "nps"
  | "short_text"
  | "long_text"
  | "email"
  | "number"
  | "slider"
  | "date"
  | "statement"
  | "ranking"
  | "phone";

export type ResponseStatus = "in_progress" | "completed" | "abandoned";

export interface RatingConfig {
  scale: 5 | 7 | 10;
  style: "numbers" | "stars" | "emoji";
  lowLabel?: string;
  highLabel?: string;
}

export interface ChoiceOption {
  id: string;
  label: string;
}

export interface RankingConfig {
  options: ChoiceOption[];
}

export interface MultipleChoiceConfig {
  options: ChoiceOption[];
  allowMultiple: boolean;
  otherOption?: boolean;
}

export interface NpsConfig {
  lowLabel?: string;
  highLabel?: string;
}

export interface TextConfig {
  placeholder?: string;
  minLength?: number;
  maxLength?: number;
}

export interface NumberConfig {
  min?: number;
  max?: number;
  placeholder?: string;
}

export interface SliderConfig {
  min: number;
  max: number;
  step: number;
  lowLabel?: string;
  highLabel?: string;
}

export interface DateConfig {
  minDate?: string;
  maxDate?: string;
}

export interface StatementConfig {
  buttonLabel?: string;
}

export type QuestionConfig =
  | ({ type: "rating" } & RatingConfig)
  | ({ type: "multiple_choice" } & MultipleChoiceConfig)
  | ({ type: "yes_no" } & Record<string, never>)
  | ({ type: "nps" } & NpsConfig)
  | ({ type: "short_text" } & TextConfig)
  | ({ type: "long_text" } & TextConfig)
  | ({ type: "email" } & Record<string, never>)
  | ({ type: "number" } & NumberConfig)
  | ({ type: "slider" } & SliderConfig)
  | ({ type: "date" } & DateConfig)
  | ({ type: "statement" } & StatementConfig)
  | ({ type: "ranking" } & RankingConfig)
  | ({ type: "phone" } & Record<string, never>);

/** `If answer to <questionId> <operator> <value> -> show this question` */
export interface LogicRule {
  questionId: string;
  operator: "equals" | "not_equals" | "includes" | "greater_than" | "less_than";
  value: string;
}

export interface QuestionLogic {
  /** When present, this question is only shown if ALL rules pass. Empty/undefined = always shown. */
  rules?: LogicRule[];
}

export interface Question {
  id: string;
  projectId: string;
  type: QuestionType;
  title: string;
  description: string | null;
  required: boolean;
  position: number;
  config: Record<string, unknown>;
  logic: QuestionLogic | null;
  internalNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

export type ProgressStyle = "bar" | "count" | "line" | "none";
export type ButtonStyle = "solid" | "outline" | "soft";
export type FontPairing = "inter" | "fraunces" | "instrument-serif" | "mono";
export type RadiusStyle = "sharp" | "soft" | "round";
export type CardStyle = "elevated" | "flat" | "outlined";

/**
 * Every field here is a deliberate personalization lever so two projects
 * using different presets look genuinely different — not just a recolored
 * copy of the same template (PRD section 56 + product feedback: forms
 * should each have their own unique style).
 */
export interface ThemeConfig {
  preset: "minimal" | "warm" | "dark" | "editorial" | "playful" | "mono" | "custom";
  accentColor: string;
  backgroundColor: string;
  textColor: string;
  cardColor: string;
  buttonStyle: ButtonStyle;
  fontPairing: FontPairing;
  radius: RadiusStyle;
  cardStyle: CardStyle;
  progressStyle: ProgressStyle;
  logoUrl?: string;
}

export interface ProjectSettings {
  showProgress: boolean;
  allowBack: boolean;
  autoAdvance: boolean;
  showQuestionNumbers: boolean;
  completionMessage: string;
  completionSubMessage: string;
  allowAnotherResponse: boolean;
  collectEmail: boolean;
  turnstileEnabled: boolean;
  estimatedMinutes: number | null;
  /** Redirect the respondent here after a short delay once they've submitted. */
  redirectUrl: string | null;
  /** Stop accepting new responses once this many have been collected. */
  maxResponses: number | null;
  /** ISO timestamps — the form is only open for responses between these (either/both optional). */
  opensAt: string | null;
  closesAt: string | null;
  /** Hide the "Powered by Feedback" footer on the respondent-facing form. */
  hidePoweredBy: boolean;
}

/** Reasons the public /f/:slug form can be unavailable, beyond the stored ProjectStatus. */
export type PublicAvailability = ProjectStatus | "not_open_yet" | "closed_by_schedule" | "quota_reached";

export interface Project {
  id: string;
  ownerId: string;
  name: string;
  description: string | null;
  publicTitle: string;
  publicDescription: string | null;
  slug: string;
  status: ProjectStatus;
  theme: ThemeConfig;
  settings: ProjectSettings;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
}

export interface ProjectWithStats extends Project {
  responseCount: number;
  completedCount: number;
  completionRate: number;
}

export interface ResponseRecord {
  id: string;
  projectId: string;
  sessionId: string;
  status: ResponseStatus;
  startedAt: string;
  completedAt: string | null;
  lastActivityAt: string;
  metadata: Record<string, unknown> | null;
}

export interface Answer {
  id: string;
  responseId: string;
  /** Null once the source question has been deleted from the builder — the snapshot below still describes it. */
  questionId: string | null;
  /** Snapshot of the question at time of answering, so edits to the question later don't corrupt history. */
  questionSnapshot: {
    type: QuestionType;
    title: string;
    config: Record<string, unknown>;
  };
  valueText: string | null;
  valueNumber: number | null;
  valueJson: unknown | null;
  createdAt: string;
  updatedAt: string;
}

export interface PublicProject {
  slug: string;
  publicTitle: string;
  publicDescription: string | null;
  status: ProjectStatus;
  theme: ThemeConfig;
  settings: Pick<
    ProjectSettings,
    | "showProgress"
    | "allowBack"
    | "autoAdvance"
    | "showQuestionNumbers"
    | "estimatedMinutes"
    | "turnstileEnabled"
    | "redirectUrl"
    | "hidePoweredBy"
    | "completionMessage"
    | "completionSubMessage"
    | "allowAnotherResponse"
  >;
  questions: Array<Pick<Question, "id" | "type" | "title" | "description" | "required" | "position" | "config" | "logic">>;
}

export type ApiSuccess<T> = { success: true; data: T };
export type ApiError = { success: false; error: { code: string; message: string } };
export type ApiResult<T> = ApiSuccess<T> | ApiError;
