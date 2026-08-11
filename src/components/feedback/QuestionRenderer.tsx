import type { ComponentType } from "react";
import type { QuestionType } from "@shared/types";
import type { QuestionInputProps } from "@/types/feedback";
import { RatingQuestion } from "./question-types/RatingQuestion";
import { ChoiceQuestion } from "./question-types/ChoiceQuestion";
import { YesNoQuestion } from "./question-types/YesNoQuestion";
import { NpsQuestion } from "./question-types/NpsQuestion";
import { ShortTextQuestion, LongTextQuestion } from "./question-types/TextQuestion";
import { EmailQuestion } from "./question-types/EmailQuestion";
import { NumberQuestion } from "./question-types/NumberQuestion";
import { SliderQuestion } from "./question-types/SliderQuestion";
import { DateQuestion } from "./question-types/DateQuestion";
import { StatementQuestion } from "./question-types/StatementQuestion";
import { RankingQuestion } from "./question-types/RankingQuestion";
import { PhoneQuestion } from "./question-types/PhoneQuestion";

/**
 * One registry entry per question type. Adding a new type later means adding
 * one line here — no growing conditional anywhere else in the app.
 */
type AnyQuestionInput = ComponentType<QuestionInputProps<never>>;

const REGISTRY: Record<QuestionType, AnyQuestionInput> = {
  rating: RatingQuestion as unknown as AnyQuestionInput,
  multiple_choice: ChoiceQuestion as unknown as AnyQuestionInput,
  yes_no: YesNoQuestion as unknown as AnyQuestionInput,
  nps: NpsQuestion as unknown as AnyQuestionInput,
  short_text: ShortTextQuestion as unknown as AnyQuestionInput,
  long_text: LongTextQuestion as unknown as AnyQuestionInput,
  email: EmailQuestion as unknown as AnyQuestionInput,
  number: NumberQuestion as unknown as AnyQuestionInput,
  slider: SliderQuestion as unknown as AnyQuestionInput,
  date: DateQuestion as unknown as AnyQuestionInput,
  statement: StatementQuestion as unknown as AnyQuestionInput,
  ranking: RankingQuestion as unknown as AnyQuestionInput,
  phone: PhoneQuestion as unknown as AnyQuestionInput,
};

export function getQuestionInputComponent(type: QuestionType) {
  return REGISTRY[type];
}

/**
 * Question types where selecting a value should auto-advance (after a
 * cancellable pause — see useAutoAdvance) rather than waiting for "Continue".
 * multiple_choice is handled separately since it only auto-advances in
 * single-select mode.
 */
export const AUTO_ADVANCE_TYPES: ReadonlySet<QuestionType> = new Set(["rating", "yes_no", "nps"]);
