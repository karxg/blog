import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PublicProject } from "@shared/types";
import { visibleQuestions, type AnswerLookup } from "@shared/logic";
import { getQuestionTypeDef } from "@shared/questionTypes";
import { api, ApiClientError } from "@/lib/api/client";
import { WelcomeScreen } from "./WelcomeScreen";
import { CompletionScreen } from "./CompletionScreen";
import { QuestionProgress } from "./QuestionProgress";
import { QuestionNavigation } from "./QuestionNavigation";
import { QuestionCardStack } from "./QuestionCardStack";
import { ConnectionBanner } from "./ConnectionBanner";
import { PoweredByBadge } from "./PoweredByBadge";
import { getQuestionInputComponent } from "./QuestionRenderer";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { useAutoAdvance } from "@/hooks/useAutoAdvance";
import { captureUrlMetadata } from "@/lib/metadata";

interface FeedbackExperienceProps {
  project: PublicProject;
  /** Preview mode never talks to the response/answer API — everything stays in memory. */
  mode?: "live" | "preview";
}

type Phase = "welcome" | "answering" | "submitting" | "completed";

const RETRY_DELAYS_MS = [500, 1500, 3000];

/** Question types where a click/tap should auto-advance after a cancellable pause, instead of waiting for "Continue". */
function isAutoAdvanceEligible(type: string, config: Record<string, unknown>): boolean {
  if (type === "rating" || type === "yes_no" || type === "nps") return true;
  if (type === "multiple_choice") return !(config as { allowMultiple?: boolean }).allowMultiple;
  return false;
}

export function FeedbackExperience({ project, mode = "live" }: FeedbackExperienceProps) {
  const [phase, setPhase] = useState<Phase>("welcome");
  const [responseId, setResponseId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<AnswerLookup>({});
  const [currentId, setCurrentId] = useState<string | null>(project.questions[0]?.id ?? null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [hasSaveError, setHasSaveError] = useState(false);

  const online = useOnlineStatus();
  const pendingSaves = useRef<Promise<boolean>[]>([]);
  const debounceTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const visible = useMemo(() => visibleQuestions(project.questions, answers), [project.questions, answers]);
  const currentIndex = visible.findIndex((q) => q.id === currentId);
  const question = currentIndex >= 0 ? visible[currentIndex] : visible[0];
  const isLast = currentIndex === visible.length - 1;

  // Warn before leaving only when there's meaningful unsaved progress (PRD section 12).
  useEffect(() => {
    function onBeforeUnload(e: BeforeUnloadEvent) {
      if (phase === "answering" && Object.keys(answers).length > 0) {
        e.preventDefault();
        e.returnValue = "";
      }
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [phase, answers]);

  const persistAnswer = useCallback(
    async (questionId: string, value: unknown): Promise<boolean> => {
      if (mode === "preview" || !responseId) return true;
      for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
        try {
          await api.post(`/api/public/responses/${responseId}/answers`, { questionId, value });
          setHasSaveError(false);
          return true;
        } catch (err) {
          if (err instanceof ApiClientError && err.status >= 400 && err.status < 500 && err.status !== 429) {
            // Validation-type failure — retrying won't help.
            return false;
          }
          if (attempt < RETRY_DELAYS_MS.length) {
            setHasSaveError(true);
            await new Promise((r) => setTimeout(r, RETRY_DELAYS_MS[attempt]));
          }
        }
      }
      setHasSaveError(true);
      return false;
    },
    [mode, responseId],
  );

  const queueSave = useCallback(
    (questionId: string, value: unknown) => {
      const p = persistAnswer(questionId, value);
      pendingSaves.current.push(p);
    },
    [persistAnswer],
  );

  const handleStart = useCallback(async () => {
    if (starting) return;
    setStarting(true);
    try {
      if (mode === "live") {
        const metadata = captureUrlMetadata(window.location.search);
        const res = await api.post<{ responseId: string; resumed: boolean; alreadyCompleted?: boolean; answers: AnswerLookup }>(
          `/api/public/projects/${project.slug}/start`,
          metadata ? { metadata } : undefined,
        );
        setResponseId(res.responseId);
        if (res.alreadyCompleted) {
          setPhase("completed");
          setStarting(false);
          return;
        }
        if (res.resumed && res.answers) {
          setAnswers(res.answers);
          const firstUnanswered = visibleQuestions(project.questions, res.answers).find((q) => !(q.id in res.answers));
          setCurrentId(firstUnanswered?.id ?? project.questions[0]?.id ?? null);
        }
      }
      setPhase("answering");
    } catch {
      setSubmitError("Something went wrong while starting this form. Please refresh and try again.");
    } finally {
      setStarting(false);
    }
  }, [mode, project.slug, project.questions, starting]);

  const handleChange = useCallback(
    (value: unknown) => {
      if (!question) return;
      setFieldError(null);
      setAnswers((prev) => ({ ...prev, [question.id]: value }));

      // Debounced background autosave while typing, so slow/lossy connections
      // don't risk a long text answer entirely (PRD section 13/74).
      const typeDef = getQuestionTypeDef(question.type);
      if (typeDef.type === "short_text" || typeDef.type === "long_text" || typeDef.type === "email" || typeDef.type === "number") {
        clearTimeout(debounceTimers.current[question.id]);
        debounceTimers.current[question.id] = setTimeout(() => queueSave(question.id, value), 1000);
      }
    },
    [question, queueSave],
  );

  const handleRestart = useCallback(() => {
    setAnswers({});
    setResponseId(null);
    setCurrentId(project.questions[0]?.id ?? null);
    setSubmitError(null);
    setPhase("welcome");
  }, [project.questions]);

  const goTo = useCallback((nextId: string | null) => {
    setFieldError(null);
    setCurrentId(nextId);
  }, []);

  const handleBack = useCallback(() => {
    if (currentIndex <= 0) return;
    goTo(visible[currentIndex - 1]?.id ?? null);
  }, [currentIndex, visible, goTo]);

  const finishUp = useCallback(async () => {
    setPhase("submitting");
    setSubmitError(null);
    const results = await Promise.all(pendingSaves.current);
    pendingSaves.current = [];

    if (results.some((ok) => !ok)) {
      setSubmitError("Something went wrong while saving your answer. Your answer hasn't been lost — please try again.");
      setPhase("answering");
      return;
    }

    if (mode === "preview" || !responseId) {
      setPhase("completed");
      return;
    }

    try {
      await api.post(`/api/public/responses/${responseId}/complete`);
      setPhase("completed");
    } catch (err) {
      setSubmitError(err instanceof ApiClientError ? err.message : "Something went wrong while submitting. Please try again.");
      setPhase("answering");
    }
  }, [mode, responseId]);

  const handleContinue = useCallback(() => {
    if (!question) return;
    const typeDef = getQuestionTypeDef(question.type);
    const value = answers[question.id];

    if (typeDef.isAnswerable) {
      const validation = typeDef.validate(value, question.config, question.required);
      if (!validation.valid) {
        setFieldError(validation.message ?? "Please check your answer.");
        return;
      }
      if (value !== undefined && value !== null && value !== "") {
        queueSave(question.id, value);
      }
    }

    clearTimeout(debounceTimers.current[question.id]);

    if (isLast) {
      void finishUp();
      return;
    }
    goTo(visible[currentIndex + 1]?.id ?? null);
  }, [question, answers, isLast, visible, currentIndex, queueSave, goTo, finishUp]);

  const autoAdvanceEnabled =
    phase === "answering" &&
    project.settings.autoAdvance &&
    !!question &&
    isAutoAdvanceEligible(question.type, question.config);

  const { pending: autoAdvancePending } = useAutoAdvance(question ? answers[question.id] : undefined, handleContinue, {
    enabled: autoAdvanceEnabled,
  });

  // Enter-to-continue, keyboard-first navigation (PRD section 8).
  useEffect(() => {
    if (phase !== "answering") return;
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isTextArea = target?.tagName === "TEXTAREA";
      if (e.key === "Enter" && !isTextArea) {
        // Individual question components already call onSubmit for their own Enter handling
        // where relevant (inputs); this is the fallback for statement screens etc.
        const typeDef = question ? getQuestionTypeDef(question.type) : null;
        if (typeDef && !typeDef.isAnswerable) handleContinue();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, question, handleContinue]);

  const showBadge = !project.settings.hidePoweredBy;

  if (phase === "welcome") {
    return (
      <>
        {project.theme.logoUrl ? (
          <img
            src={project.theme.logoUrl}
            alt=""
            className="mx-auto mt-8 h-10 w-auto object-contain"
            style={{ position: "absolute", top: 0, left: "50%", transform: "translateX(-50%)" }}
          />
        ) : null}
        <WelcomeScreen
          title={project.publicTitle}
          description={project.publicDescription}
          questionCount={project.questions.filter((q) => getQuestionTypeDef(q.type).isAnswerable).length}
          estimatedMinutes={project.settings.estimatedMinutes}
          onStart={handleStart}
          loading={starting}
          buttonStyle={project.theme.buttonStyle}
        />
        {showBadge ? <PoweredByBadge /> : null}
      </>
    );
  }

  if (phase === "completed") {
    return (
      <>
        <CompletionScreen
          message={project.settings.completionMessage}
          subMessage={project.settings.completionSubMessage}
          allowAnotherResponse={project.settings.allowAnotherResponse}
          onRestart={handleRestart}
          redirectUrl={mode === "live" ? project.settings.redirectUrl : null}
        />
        {showBadge ? <PoweredByBadge /> : null}
      </>
    );
  }

  if (!question) {
    return (
      <CompletionScreen message="Nothing to answer here yet." subMessage="This form doesn't have any questions." allowAnotherResponse={false} />
    );
  }

  const InputComponent = getQuestionInputComponent(question.type);
  const typeDef = getQuestionTypeDef(question.type);

  return (
    <div className="relative min-h-[100dvh]">
      <QuestionProgress style={project.settings.showProgress ? project.theme.progressStyle : "none"} current={currentIndex + 1} total={visible.length} />

      <div className="flex min-h-[100dvh] flex-col items-center justify-center px-6 py-20">
        <div className="w-full max-w-2xl">
          <QuestionCardStack key={question.id} cardStyle={project.theme.cardStyle}>
            {project.settings.showQuestionNumbers && typeDef.isAnswerable ? (
              <p className="mb-3 text-sm font-medium text-text-tertiary">
                {String(currentIndex + 1).padStart(2, "0")} → {question.required ? "Required" : "Optional"}
              </p>
            ) : null}
            <h2
              className="text-balance text-2xl font-semibold leading-snug tracking-tight text-text-primary sm:text-3xl"
              style={{ fontFamily: "var(--font-heading)" }}
            >
              {question.title}
            </h2>
            {question.description ? <p className="mt-2 text-base text-text-secondary">{question.description}</p> : null}

            <div className="mt-8">
              <InputComponent
                question={question}
                value={answers[question.id] as never}
                onChange={handleChange as never}
                onSubmit={handleContinue}
                autoFocus
                error={fieldError}
                disabled={phase === "submitting"}
                pending={autoAdvancePending}
              />
            </div>

            {fieldError ? (
              <p role="alert" className="mt-3 text-sm text-danger">
                {fieldError}
              </p>
            ) : null}
            {submitError ? (
              <p role="alert" className="mt-3 text-sm text-danger">
                {submitError}
              </p>
            ) : null}

            <QuestionNavigation
              onBack={handleBack}
              onContinue={handleContinue}
              canGoBack={project.settings.allowBack && currentIndex > 0}
              isLast={isLast}
              showEnterHint={typeDef.type === "short_text" || typeDef.type === "long_text" || typeDef.type === "email" || typeDef.type === "number" || typeDef.type === "date" || typeDef.type === "statement" || typeDef.type === "slider" || typeDef.type === "phone" || typeDef.type === "ranking"}
              disabled={phase === "submitting"}
              buttonStyle={project.theme.buttonStyle}
            />
          </QuestionCardStack>
        </div>
      </div>

      {!online ? <ConnectionBanner kind="offline" /> : hasSaveError ? <ConnectionBanner kind="save-error" /> : null}
      {showBadge ? <PoweredByBadge /> : null}
    </div>
  );
}
