import { useState } from "react";
import type { Question } from "@shared/types";
import { getQuestionTypeDef } from "@shared/questionTypes";
import { cn } from "@/lib/utils";

interface QuestionListProps {
  questions: Question[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onReorder: (orderedIds: string[]) => void;
  onAdd: () => void;
}

export function QuestionList({ questions, selectedId, onSelect, onReorder, onAdd }: QuestionListProps) {
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);

  function handleDrop(targetId: string) {
    if (!dragId || dragId === targetId) {
      setDragId(null);
      setOverId(null);
      return;
    }
    const ids = questions.map((q) => q.id);
    const from = ids.indexOf(dragId);
    const to = ids.indexOf(targetId);
    ids.splice(from, 1);
    ids.splice(to, 0, dragId);
    onReorder(ids);
    setDragId(null);
    setOverId(null);
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 space-y-1 overflow-y-auto p-2">
        {questions.map((q, i) => {
          const typeDef = getQuestionTypeDef(q.type);
          const selected = q.id === selectedId;
          return (
            <div
              key={q.id}
              draggable
              onDragStart={() => setDragId(q.id)}
              onDragOver={(e) => {
                e.preventDefault();
                setOverId(q.id);
              }}
              onDrop={() => handleDrop(q.id)}
              onDragEnd={() => {
                setDragId(null);
                setOverId(null);
              }}
              onClick={() => onSelect(q.id)}
              className={cn(
                "group flex cursor-grab items-start gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-colors active:cursor-grabbing",
                selected ? "border-accent bg-accent/[0.06]" : "border-transparent hover:bg-surface-hover",
                overId === q.id && dragId !== q.id ? "border-t-2 border-t-accent" : "",
              )}
            >
              <span className="mt-0.5 text-xs font-medium tabular-nums text-text-tertiary">{String(i + 1).padStart(2, "0")}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-text-primary">{q.title || "Untitled question"}</p>
                <p className="mt-0.5 text-xs text-text-tertiary">
                  {typeDef.label}
                  {q.required ? " · Required" : ""}
                </p>
              </div>
            </div>
          );
        })}
      </div>
      <div className="border-t border-border p-2">
        <button
          onClick={onAdd}
          className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-border-strong py-2.5 text-sm font-medium text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary"
        >
          + Add question
        </button>
      </div>
    </div>
  );
}
