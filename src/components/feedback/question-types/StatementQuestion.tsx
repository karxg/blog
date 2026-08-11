import type { QuestionInputProps } from "@/types/feedback";

/** Statement / information screens have no answer control — they're intro copy or section breaks. */
export function StatementQuestion(_props: QuestionInputProps<never>) {
  return null;
}
