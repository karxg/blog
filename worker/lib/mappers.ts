import type { Answer, Project, ProjectSettings, Question, ResponseRecord, ThemeConfig } from "@shared/types";

export const DEFAULT_THEME: ThemeConfig = {
  preset: "minimal",
  accentColor: "#1a1a18",
  backgroundColor: "#ffffff",
  textColor: "#1a1a18",
  cardColor: "#ffffff",
  buttonStyle: "solid",
  fontPairing: "inter",
  radius: "soft",
  cardStyle: "elevated",
  progressStyle: "bar",
};

export const DEFAULT_SETTINGS: ProjectSettings = {
  showProgress: true,
  allowBack: true,
  autoAdvance: true,
  showQuestionNumbers: true,
  completionMessage: "That's a wrap.",
  completionSubMessage: "Thanks for taking the time to help us improve.",
  allowAnotherResponse: false,
  collectEmail: false,
  turnstileEnabled: false,
  estimatedMinutes: null,
  redirectUrl: null,
  maxResponses: null,
  opensAt: null,
  closesAt: null,
  hidePoweredBy: false,
};

interface ProjectRow {
  id: string;
  owner_id: string;
  name: string;
  description: string | null;
  public_title: string;
  public_description: string | null;
  slug: string;
  status: string;
  theme_config: string;
  settings_json: string;
  created_at: string;
  updated_at: string;
  published_at: string | null;
}

export function mapProject(row: ProjectRow): Project {
  return {
    id: row.id,
    ownerId: row.owner_id,
    name: row.name,
    description: row.description,
    publicTitle: row.public_title,
    publicDescription: row.public_description,
    slug: row.slug,
    status: row.status as Project["status"],
    theme: { ...DEFAULT_THEME, ...safeParse(row.theme_config) },
    settings: { ...DEFAULT_SETTINGS, ...safeParse(row.settings_json) },
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    publishedAt: row.published_at,
  };
}

interface QuestionRow {
  id: string;
  project_id: string;
  position: number;
  type: string;
  title: string;
  description: string | null;
  required: number;
  config_json: string;
  logic_json: string | null;
  internal_notes: string | null;
  created_at: string;
  updated_at: string;
}

export function mapQuestion(row: QuestionRow): Question {
  return {
    id: row.id,
    projectId: row.project_id,
    position: row.position,
    type: row.type as Question["type"],
    title: row.title,
    description: row.description,
    required: row.required === 1,
    config: safeParse(row.config_json) ?? {},
    logic: row.logic_json ? safeParse(row.logic_json) : null,
    internalNotes: row.internal_notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

interface ResponseRow {
  id: string;
  project_id: string;
  session_id: string;
  status: string;
  started_at: string;
  completed_at: string | null;
  last_activity_at: string;
  metadata_json: string | null;
}

export function mapResponse(row: ResponseRow): ResponseRecord {
  return {
    id: row.id,
    projectId: row.project_id,
    sessionId: row.session_id,
    status: row.status as ResponseRecord["status"],
    startedAt: row.started_at,
    completedAt: row.completed_at,
    lastActivityAt: row.last_activity_at,
    metadata: row.metadata_json ? safeParse(row.metadata_json) : null,
  };
}

interface AnswerRow {
  id: string;
  response_id: string;
  question_id: string | null;
  question_snapshot_json: string;
  value_text: string | null;
  value_number: number | null;
  value_json: string | null;
  created_at: string;
  updated_at: string;
}

export function mapAnswer(row: AnswerRow): Answer {
  return {
    id: row.id,
    responseId: row.response_id,
    questionId: row.question_id,
    questionSnapshot:
      (safeParse(row.question_snapshot_json) as unknown as Answer["questionSnapshot"] | null) ?? {
        type: "short_text",
        title: "",
        config: {},
      },
    valueText: row.value_text,
    valueNumber: row.value_number,
    valueJson: row.value_json ? safeParse(row.value_json) : null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function safeParse(json: string | null | undefined): Record<string, unknown> | null {
  if (!json) return null;
  try {
    return JSON.parse(json);
  } catch {
    return null;
  }
}
