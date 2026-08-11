import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import type { PublicProject, ProjectStatus } from "@shared/types";
import { api, ApiClientError } from "@/lib/api/client";
import { themeToCssVars } from "@/lib/theme";
import { FeedbackExperience } from "@/components/feedback/FeedbackExperience";
import { UnavailableScreen } from "@/components/feedback/UnavailableScreen";
import { PageLoading } from "@/components/ui/PageLoading";

const UNAVAILABLE_MESSAGES: Record<ProjectStatus, string> = {
  draft: "This feedback form isn't available yet.",
  paused: "This feedback form is temporarily closed.",
  archived: "This feedback form is no longer accepting responses.",
  published: "",
};

export default function FeedbackPage() {
  const { slug } = useParams<{ slug: string }>();
  const [state, setState] = useState<
    | { kind: "loading" }
    | { kind: "unavailable"; message: string }
    | { kind: "ready"; project: PublicProject }
  >({ kind: "loading" });

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    api
      .get<{ status: ProjectStatus; project: PublicProject | null }>(`/api/public/projects/${slug}`)
      .then((res) => {
        if (cancelled) return;
        if (res.status === "published" && res.project) {
          setState({ kind: "ready", project: res.project });
        } else {
          setState({ kind: "unavailable", message: UNAVAILABLE_MESSAGES[res.status] || "This form isn't available." });
        }
      })
      .catch((err) => {
        if (cancelled) return;
        const message = err instanceof ApiClientError ? err.message : "This feedback form doesn't exist.";
        setState({ kind: "unavailable", message });
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => {
    if (state.kind === "ready") document.title = state.project.publicTitle;
  }, [state]);

  if (state.kind === "loading") return <PageLoading />;
  if (state.kind === "unavailable") return <UnavailableScreen message={state.message} />;

  return (
    <div style={themeToCssVars(state.project.theme)}>
      <FeedbackExperience project={state.project} mode="live" />
    </div>
  );
}
