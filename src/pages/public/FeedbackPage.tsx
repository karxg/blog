import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import type { PublicProject, PublicAvailability } from "@shared/types";
import { api, ApiClientError } from "@/lib/api/client";
import { themeToCssVars } from "@/lib/theme";
import { FeedbackExperience } from "@/components/feedback/FeedbackExperience";
import { UnavailableScreen } from "@/components/feedback/UnavailableScreen";
import { PageLoading } from "@/components/ui/PageLoading";

const UNAVAILABLE_MESSAGES: Record<Exclude<PublicAvailability, "published">, string> = {
  draft: "This feedback form isn't available yet.",
  paused: "This feedback form is temporarily closed.",
  archived: "This feedback form is no longer accepting responses.",
  not_open_yet: "This feedback form isn't open yet.",
  closed_by_schedule: "This feedback form has closed.",
  quota_reached: "This feedback form has reached its response limit.",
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
      .get<{ status: PublicAvailability; project: PublicProject | null }>(`/api/public/projects/${slug}`)
      .then((res) => {
        if (cancelled) return;
        if (res.status === "published" && res.project) {
          setState({ kind: "ready", project: res.project });
        } else {
          const message = UNAVAILABLE_MESSAGES[res.status as Exclude<PublicAvailability, "published">];
          setState({ kind: "unavailable", message: message || "This form isn't available." });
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
