import type { QuestionType } from "./types";

export interface TemplateQuestion {
  type: QuestionType;
  title: string;
  description?: string | null;
  required?: boolean;
  config?: Record<string, unknown>;
}

export interface ProjectTemplate {
  id: string;
  name: string;
  description: string;
  questions: TemplateQuestion[];
}

/** Seed set of ready-to-publish question sets, offered as a starting point in the create-project flow. */
export const PROJECT_TEMPLATES: ProjectTemplate[] = [
  {
    id: "nps-checkin",
    name: "NPS check-in",
    description: "A quick, focused way to track Net Promoter Score over time.",
    questions: [
      { type: "nps", title: "How likely are you to recommend us to a friend or colleague?", required: true },
      { type: "short_text", title: "What's the main reason for your score?", required: false, config: { maxLength: 300 } },
    ],
  },
  {
    id: "csat",
    name: "Customer satisfaction",
    description: "Measure satisfaction with a recent experience and surface what to improve.",
    questions: [
      { type: "rating", title: "How satisfied were you with your experience?", required: true, config: { scale: 5, style: "stars" } },
      {
        type: "multiple_choice",
        title: "What could we improve?",
        required: false,
        config: {
          allowMultiple: true,
          options: [
            { id: "opt_speed", label: "Speed" },
            { id: "opt_quality", label: "Quality" },
            { id: "opt_support", label: "Support" },
            { id: "opt_price", label: "Price" },
          ],
        },
      },
      { type: "long_text", title: "Anything else you'd like to share?", required: false, config: { maxLength: 2000 } },
    ],
  },
  {
    id: "event-feedback",
    name: "Event feedback",
    description: "Post-event survey covering usefulness, highlights, and likelihood to return.",
    questions: [
      { type: "rating", title: "How useful was the event?", required: true, config: { scale: 10, style: "numbers" } },
      {
        type: "multiple_choice",
        title: "What was the most valuable part?",
        required: true,
        config: {
          allowMultiple: false,
          options: [
            { id: "opt_content", label: "Content" },
            { id: "opt_speakers", label: "Speakers" },
            { id: "opt_networking", label: "Networking" },
            { id: "opt_other", label: "Other" },
          ],
        },
      },
      { type: "yes_no", title: "Would you attend another one?", required: true },
      { type: "long_text", title: "What should we improve for next time?", required: false, config: { maxLength: 2000 } },
    ],
  },
  {
    id: "product-beta",
    name: "Product / beta feedback",
    description: "Lightweight check-in for beta testers and early users.",
    questions: [
      { type: "yes_no", title: "Would you recommend this to a friend?", required: true },
      { type: "short_text", title: "What's the one thing we should fix first?", required: false, config: { maxLength: 300 } },
      { type: "rating", title: "Overall, how would you rate your experience so far?", required: true, config: { scale: 5, style: "numbers" } },
    ],
  },
  {
    id: "waitlist",
    name: "Waitlist / contact",
    description: "Simple sign-up form to capture interest before you're ready to launch.",
    questions: [
      { type: "short_text", title: "What's your name?", required: true, config: { maxLength: 120 } },
      { type: "email", title: "What's your email?", required: true },
      { type: "long_text", title: "Anything you'd like us to know?", required: false, config: { maxLength: 1000 } },
    ],
  },
];

export function getTemplate(id: string): ProjectTemplate | undefined {
  return PROJECT_TEMPLATES.find((t) => t.id === id);
}
