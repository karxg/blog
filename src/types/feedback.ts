import type { PublicProject } from "@shared/types";

export type PublicQuestion = PublicProject["questions"][number];

/** Shared prop contract every question-type input component implements (PRD section 71). */
export interface QuestionInputProps<TValue = unknown> {
  question: PublicQuestion;
  value: TValue | undefined;
  onChange: (value: TValue) => void;
  /** Call when the respondent's interaction itself should advance to the next question (e.g. tapping a rating). */
  onSubmit: () => void;
  autoFocus?: boolean;
  error?: string | null;
  disabled?: boolean;
  /** True while a selection is auto-advancing and can still be changed (see useAutoAdvance). */
  pending?: boolean;
}
