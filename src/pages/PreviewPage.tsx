import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import type { Project, Question, PublicProject } from "@shared/types";
import { api } from "@/lib/api/client";
import { themeToCssVars } from "@/lib/theme";
import { FeedbackExperience } from "@/components/feedback/FeedbackExperience";
import { PageLoading } from "@/components/ui/PageLoading";
import { cn } from "@/lib/utils";

function toPublicProject(project: Project, questions: Question[]): PublicProject {
  return {
    slug: project.slug,
    publicTitle: project.publicTitle,
    publicDescription: project.publicDescription,
    status: project.status,
    theme: project.theme,
    settings: {
      showProgress: project.settings.showProgress,
      allowBack: project.settings.allowBack,
      autoAdvance: project.settings.autoAdvance,
      showQuestionNumbers: project.settings.showQuestionNumbers,
      estimatedMinutes: project.settings.estimatedMinutes,
      turnstileEnabled: false,
      // Never actually redirect away from a preview, even if the live project has one configured.
      redirectUrl: null,
      hidePoweredBy: project.settings.hidePoweredBy,
      completionMessage: project.settings.completionMessage,
      completionSubMessage: project.settings.completionSubMessage,
      allowAnotherResponse: project.settings.allowAnotherResponse,
    },
    questions: questions
      .sort((a, b) => a.position - b.position)
      .map((q) => ({
        id: q.id,
        type: q.type,
        title: q.title,
        description: q.description,
        required: q.required,
        position: q.position,
        config: q.config,
        logic: q.logic,
      })),
  };
}

export default function PreviewPage() {
  const { id } = useParams<{ id: string }>();
  const [publicProject, setPublicProject] = useState<PublicProject | null>(null);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [resetKey, setResetKey] = useState(0);

  useEffect(() => {
    if (!id) return;
    Promise.all([api.get<Project>(`/api/projects/${id}`), api.get<Question[]>(`/api/projects/${id}/questions`)]).then(
      ([project, questions]) => setPublicProject(toPublicProject(project, questions)),
    );
  }, [id]);

  if (!publicProject) return <PageLoading />;

  return (
    <div className="flex min-h-screen flex-col bg-surface-hover">
      <header className="flex items-center justify-between border-b border-border bg-surface px-4 py-3">
        <Link to={`/admin/projects/${id}`} className="text-sm font-medium text-text-secondary hover:text-text-primary">
          ← Back to builder
        </Link>
        <div className="flex items-center gap-1 rounded-lg border border-border p-1">
          {(["desktop", "mobile"] as const).map((d) => (
            <button
              key={d}
              onClick={() => setDevice(d)}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium capitalize transition-colors",
                device === d ? "bg-accent text-accent-contrast" : "text-text-secondary hover:text-text-primary",
              )}
            >
              {d}
            </button>
          ))}
        </div>
        <button onClick={() => setResetKey((k) => k + 1)} className="text-sm font-medium text-text-secondary hover:text-text-primary">
          Restart preview
        </button>
      </header>

      <div className="flex flex-1 items-center justify-center overflow-auto p-6">
        <div
          className={cn(
            "overflow-hidden rounded-xl border border-border bg-background shadow-2xl transition-[width,height] duration-base",
            device === "desktop" ? "h-[min(800px,85vh)] w-full max-w-4xl" : "h-[812px] w-[375px] max-h-[85vh]",
          )}
        >
          <div className="h-full overflow-auto" style={themeToCssVars(publicProject.theme)}>
            <FeedbackExperience key={resetKey} project={publicProject} mode="preview" />
          </div>
        </div>
      </div>
    </div>
  );
}
