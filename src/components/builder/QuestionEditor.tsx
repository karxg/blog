import { useEffect, useState } from "react";
import type { Question, LogicRule } from "@shared/types";
import { getQuestionTypeDef } from "@shared/questionTypes";
import { QuestionConfigEditor } from "./QuestionConfigEditor";
import { LogicEditor } from "./LogicEditor";
import { Toggle } from "@/components/ui/Toggle";
import { Textarea } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

interface QuestionEditorProps {
  question: Question;
  earlierQuestions: Question[];
  onUpdate: (patch: Partial<Pick<Question, "title" | "description" | "required" | "config" | "logic" | "internalNotes">>) => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

export function QuestionEditor({ question, earlierQuestions, onUpdate, onDuplicate, onDelete }: QuestionEditorProps) {
  const typeDef = getQuestionTypeDef(question.type);
  const [title, setTitle] = useState(question.title);
  const [description, setDescription] = useState(question.description ?? "");

  useEffect(() => {
    setTitle(question.title);
    setDescription(question.description ?? "");
  }, [question.id, question.title, question.description]);

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6 flex items-center justify-between">
        <span className="rounded-full bg-surface-hover px-3 py-1 text-xs font-medium text-text-secondary">{typeDef.label}</span>
        <div className="flex gap-2">
          <Button size="sm" variant="ghost" onClick={onDuplicate}>
            Duplicate
          </Button>
          <Button size="sm" variant="ghost" className="text-danger hover:bg-danger/10" onClick={onDelete}>
            Delete
          </Button>
        </div>
      </div>

      {/* Inline editing directly on the canvas (PRD section 24) */}
      <textarea
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={() => title !== question.title && onUpdate({ title })}
        placeholder="Type your question…"
        rows={1}
        className="w-full resize-none overflow-hidden border-0 bg-transparent text-2xl font-semibold leading-snug text-text-primary outline-none placeholder:text-text-tertiary"
        style={{ height: "auto" }}
        onInput={(e) => {
          const el = e.currentTarget;
          el.style.height = "auto";
          el.style.height = `${el.scrollHeight}px`;
        }}
      />
      <textarea
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        onBlur={() => description !== (question.description ?? "") && onUpdate({ description: description || null })}
        placeholder="Add a description or help text (optional)"
        rows={1}
        className="mt-2 w-full resize-none border-0 bg-transparent text-base text-text-secondary outline-none placeholder:text-text-tertiary"
      />

      {typeDef.isAnswerable ? (
        <div className="mt-6">
          <QuestionConfigEditor type={question.type} config={question.config} onChange={(config) => onUpdate({ config })} />
        </div>
      ) : null}

      <div className="mt-8 space-y-6 border-t border-border pt-6">
        {typeDef.isAnswerable ? (
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-text-primary">Required</span>
            <Toggle checked={question.required} onChange={(v) => onUpdate({ required: v })} label="Required" />
          </div>
        ) : null}

        <div>
          <p className="mb-2 text-sm font-medium text-text-primary">Logic</p>
          <LogicEditor
            question={question}
            earlierQuestions={earlierQuestions}
            onChange={(rules: LogicRule[]) => onUpdate({ logic: rules.length > 0 ? { rules } : null })}
          />
        </div>

        <div>
          <p className="mb-2 text-sm font-medium text-text-primary">Internal notes</p>
          <Textarea
            value={question.internalNotes ?? ""}
            onChange={(e) => onUpdate({ internalNotes: e.target.value || null })}
            placeholder="Notes only you can see."
            className="min-h-[80px] text-sm"
          />
        </div>
      </div>
    </div>
  );
}
