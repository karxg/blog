import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { Project, Question, QuestionType, ThemeConfig, ProjectSettings } from "@shared/types";
import { getQuestionTypeDef } from "@shared/questionTypes";
import { api, ApiClientError } from "@/lib/api/client";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { PageLoading } from "@/components/ui/PageLoading";
import { SaveIndicator, type SaveState } from "@/components/admin/SaveIndicator";
import { QuestionList } from "@/components/builder/QuestionList";
import { QuestionEditor } from "@/components/builder/QuestionEditor";
import { AddQuestionDialog } from "@/components/builder/AddQuestionDialog";
import { ProjectSettingsDrawer } from "@/components/builder/ProjectSettingsDrawer";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn } from "@/lib/utils";
import { useDebouncedCallback } from "@/hooks/useDebouncedCallback";

type MobileTab = "questions" | "canvas" | "settings";

export default function ProjectBuilderPage() {
  const { id } = useParams<{ id: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Question | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [statusBusy, setStatusBusy] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState(false);
  const [mobileTab, setMobileTab] = useState<MobileTab>("questions");
  const [nameDraft, setNameDraft] = useState("");

  const load = useCallback(async () => {
    if (!id) return;
    const [p, qs] = await Promise.all([api.get<Project>(`/api/projects/${id}`), api.get<Question[]>(`/api/projects/${id}/questions`)]);
    setProject(p);
    setNameDraft(p.name);
    setQuestions(qs.sort((a, b) => a.position - b.position));
    setSelectedId((prev) => prev ?? qs[0]?.id ?? null);
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const selected = questions?.find((q) => q.id === selectedId) ?? null;

  async function handleUpdateQuestion(questionId: string, patch: Partial<Question>) {
    setSaveState("saving");
    try {
      const updated = await api.patch<Question>(`/api/questions/${questionId}`, patch);
      setQuestions((prev) => prev?.map((q) => (q.id === questionId ? updated : q)) ?? null);
      setSaveState("saved");
      setTimeout(() => setSaveState((s) => (s === "saved" ? "idle" : s)), 1500);
    } catch {
      setSaveState("error");
    }
  }

  async function handleAddQuestion(type: QuestionType) {
    if (!id) return;
    const typeDef = getQuestionTypeDef(type);
    const created = await api.post<Question>(`/api/projects/${id}/questions`, {
      type,
      title: type === "statement" ? "A quick note before we start" : "New question",
      required: typeDef.isAnswerable,
    });
    setQuestions((prev) => [...(prev ?? []), created]);
    setSelectedId(created.id);
    setMobileTab("canvas");
  }

  async function handleReorder(orderedIds: string[]) {
    if (!id || !questions) return;
    const byId = new Map(questions.map((q) => [q.id, q]));
    setQuestions(orderedIds.map((qid, i) => ({ ...byId.get(qid)!, position: i })));
    await api.post(`/api/projects/${id}/questions/reorder`, { order: orderedIds }).catch(() => load());
  }

  async function handleDuplicateQuestion(question: Question) {
    const created = await api.post<Question>(`/api/questions/${question.id}/duplicate`);
    setQuestions((prev) => [...(prev ?? []), created]);
    setSelectedId(created.id);
  }

  async function confirmDeleteQuestion() {
    if (!deleteTarget || !questions) return;
    await api.del(`/api/questions/${deleteTarget.id}`);
    const remaining = questions.filter((q) => q.id !== deleteTarget.id);
    setQuestions(remaining);
    if (selectedId === deleteTarget.id) setSelectedId(remaining[0]?.id ?? null);
    setDeleteTarget(null);
  }

  const debouncedRename = useDebouncedCallback(async (name: string) => {
    if (!id) return;
    setSaveState("saving");
    try {
      const updated = await api.patch<Project>(`/api/projects/${id}`, { name });
      setProject(updated);
      setSaveState("saved");
      setTimeout(() => setSaveState((s) => (s === "saved" ? "idle" : s)), 1500);
    } catch {
      setSaveState("error");
    }
  }, 700);

  async function handleSettingsSave(patch: {
    name?: string;
    publicTitle?: string;
    publicDescription?: string | null;
    slug?: string;
    theme?: Partial<ThemeConfig>;
    settings?: Partial<ProjectSettings>;
  }) {
    if (!id) return;
    const updated = await api.patch<Project>(`/api/projects/${id}`, patch);
    setProject(updated);
    setNameDraft(updated.name);
  }

  async function handlePublishToggle() {
    if (!project) return;
    setStatusBusy(true);
    try {
      const action = project.status === "published" ? "pause" : "publish";
      const updated = await api.post<Project>(`/api/projects/${project.id}/${action}`);
      setProject(updated);
    } catch (err) {
      if (err instanceof ApiClientError) alert(err.message);
    } finally {
      setStatusBusy(false);
    }
  }

  async function handleCopyLink() {
    if (!project) return;
    await navigator.clipboard.writeText(`${window.location.origin}/f/${project.slug}`).catch(() => {});
    setCopyFeedback(true);
    setTimeout(() => setCopyFeedback(false), 1500);
  }

  if (!project || !questions) return <PageLoading />;

  const earlierQuestionsFor = (question: Question) => questions.filter((q) => q.position < question.position);

  return (
    <div className="flex h-screen flex-col bg-background">
      <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link to="/admin/projects" className="shrink-0 text-sm text-text-secondary hover:text-text-primary">
            ← Projects
          </Link>
          <input
            value={nameDraft}
            onChange={(e) => {
              setNameDraft(e.target.value);
              debouncedRename(e.target.value);
            }}
            className="min-w-0 flex-1 truncate border-0 bg-transparent text-base font-semibold text-text-primary outline-none"
            aria-label="Project name"
          />
          <StatusBadge status={project.status} />
          <SaveIndicator state={saveState} />
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button size="sm" variant="ghost" onClick={() => setSettingsOpen(true)}>
            Settings
          </Button>
          <Link to={`/preview/${project.id}`}>
            <Button size="sm" variant="secondary">
              Preview
            </Button>
          </Link>
          {project.status === "published" ? (
            <Button size="sm" variant="secondary" onClick={handleCopyLink}>
              {copyFeedback ? "Copied!" : "Copy link"}
            </Button>
          ) : null}
          {project.status !== "archived" ? (
            <Button size="sm" onClick={handlePublishToggle} loading={statusBusy}>
              {project.status === "published" ? "Pause" : "Publish"}
            </Button>
          ) : null}
        </div>
      </header>

      {/* Mobile tabs */}
      <div className="flex border-b border-border md:hidden">
        {(["questions", "canvas", "settings"] as MobileTab[]).map((t) => (
          <button
            key={t}
            onClick={() => setMobileTab(t)}
            className={cn(
              "flex-1 py-2.5 text-sm font-medium capitalize",
              mobileTab === t ? "border-b-2 border-accent text-text-primary" : "text-text-tertiary",
            )}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="flex flex-1 overflow-hidden">
        <aside className={cn("w-full shrink-0 overflow-hidden border-border md:block md:w-64 md:border-r", mobileTab === "questions" ? "block" : "hidden")}>
          <QuestionList
            questions={questions}
            selectedId={selectedId}
            onSelect={(qid) => {
              setSelectedId(qid);
              setMobileTab("canvas");
            }}
            onReorder={handleReorder}
            onAdd={() => setAddOpen(true)}
          />
        </aside>

        <main className={cn("flex-1 overflow-y-auto px-6 py-10 md:block", mobileTab === "canvas" ? "block" : "hidden")}>
          {selected ? (
            <QuestionEditor
              key={selected.id}
              question={selected}
              earlierQuestions={earlierQuestionsFor(selected)}
              onUpdate={(patch) => handleUpdateQuestion(selected.id, patch)}
              onDuplicate={() => handleDuplicateQuestion(selected)}
              onDelete={() => setDeleteTarget(selected)}
            />
          ) : (
            <EmptyState
              title="No questions yet."
              description="Add your first question to start building this feedback experience."
              action={<Button onClick={() => setAddOpen(true)}>+ Add question</Button>}
            />
          )}
        </main>
      </div>

      <AddQuestionDialog open={addOpen} onClose={() => setAddOpen(false)} onPick={handleAddQuestion} />
      {settingsOpen ? (
        <ProjectSettingsDrawer project={project} onClose={() => setSettingsOpen(false)} onSave={handleSettingsSave} />
      ) : null}
      <ConfirmDialog
        open={deleteTarget !== null}
        title={`Delete "${deleteTarget?.title || "this question"}"?`}
        description="Historical responses that already answered this question will keep their data — but it will be removed from the live form."
        confirmLabel="Delete"
        danger
        onConfirm={confirmDeleteQuestion}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
