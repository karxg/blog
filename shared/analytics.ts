import type { calculateNps, calculateRatingStats, calculateChoiceStats, DropoffPoint } from "./stats";

export interface ProjectAnalytics {
  totalResponses: number;
  completedResponses: number;
  partialResponses: number;
  completionRate: number;
  averageCompletionSeconds: number | null;
  responsesOverTime: { date: string; count: number }[];
  dropoff: DropoffPoint[];
  questions: QuestionAnalytics[];
}

export type QuestionAnalytics =
  | {
      questionId: string;
      type: "rating" | "nps";
      title: string;
      answered: number;
      skipped: number;
      stats: ReturnType<typeof calculateRatingStats> | ReturnType<typeof calculateNps>;
    }
  | { questionId: string; type: "multiple_choice"; title: string; answered: number; skipped: number; stats: ReturnType<typeof calculateChoiceStats> }
  | { questionId: string; type: "yes_no"; title: string; answered: number; skipped: number; stats: { yes: number; no: number } }
  | {
      questionId: string;
      type: "short_text" | "long_text" | "email" | "number" | "slider" | "date";
      title: string;
      answered: number;
      skipped: number;
      responses: string[];
    }
  | { questionId: string; type: "statement"; title: string; answered: number; skipped: number };
