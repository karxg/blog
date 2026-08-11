import type { Question, LogicRule } from "@shared/types";
import { getQuestionTypeDef } from "@shared/questionTypes";
import { Input } from "@/components/ui/Input";

interface LogicEditorProps {
  question: Question;
  /** Only earlier questions can gate a later one — keeps the mental model linear, per PRD section 26. */
  earlierQuestions: Question[];
  onChange: (rules: LogicRule[]) => void;
}

const OPERATOR_LABELS: Record<LogicRule["operator"], string> = {
  equals: "is",
  not_equals: "is not",
  includes: "contains",
  greater_than: "is greater than",
  less_than: "is less than",
};

export function LogicEditor({ question, earlierQuestions, onChange }: LogicEditorProps) {
  const rules = question.logic?.rules ?? [];

  function updateRule(index: number, patch: Partial<LogicRule>) {
    const next = rules.map((r, i) => (i === index ? { ...r, ...patch } : r));
    onChange(next);
  }
  function addRule() {
    const first = earlierQuestions[0];
    if (!first) return;
    onChange([...rules, { questionId: first.id, operator: "equals", value: "" }]);
  }
  function removeRule(index: number) {
    onChange(rules.filter((_, i) => i !== index));
  }

  if (earlierQuestions.length === 0) {
    return <p className="text-xs text-text-tertiary">No earlier questions to branch from yet.</p>;
  }

  return (
    <div className="space-y-3">
      {rules.map((rule, i) => {
        const source = earlierQuestions.find((q) => q.id === rule.questionId);
        const choiceOptions = source && source.type === "multiple_choice" ? ((source.config as { options?: { id: string; label: string }[] }).options ?? []) : null;
        return (
          <div key={i} className="space-y-2 rounded-lg border border-border p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-text-tertiary">If answer to…</span>
              <button onClick={() => removeRule(i)} className="text-xs text-text-tertiary hover:text-danger">
                Remove
              </button>
            </div>
            <select
              value={rule.questionId}
              onChange={(e) => updateRule(i, { questionId: e.target.value })}
              className="h-9 w-full rounded-md border border-border-strong bg-surface px-2 text-sm"
            >
              {earlierQuestions.map((q) => (
                <option key={q.id} value={q.id}>
                  {q.title || "Untitled question"}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <select
                value={rule.operator}
                onChange={(e) => updateRule(i, { operator: e.target.value as LogicRule["operator"] })}
                className="h-9 flex-1 rounded-md border border-border-strong bg-surface px-2 text-sm"
              >
                {Object.entries(OPERATOR_LABELS).map(([op, label]) => (
                  <option key={op} value={op}>
                    {label}
                  </option>
                ))}
              </select>
              {source?.type === "yes_no" ? (
                <select
                  value={rule.value}
                  onChange={(e) => updateRule(i, { value: e.target.value })}
                  className="h-9 flex-1 rounded-md border border-border-strong bg-surface px-2 text-sm"
                >
                  <option value="yes">Yes</option>
                  <option value="no">No</option>
                </select>
              ) : choiceOptions ? (
                <select
                  value={rule.value}
                  onChange={(e) => updateRule(i, { value: e.target.value })}
                  className="h-9 flex-1 rounded-md border border-border-strong bg-surface px-2 text-sm"
                >
                  {choiceOptions.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </select>
              ) : (
                <Input value={rule.value} onChange={(e) => updateRule(i, { value: e.target.value })} className="h-9 flex-1" />
              )}
            </div>
            <p className="text-xs text-text-tertiary">
              → show <span className="font-medium text-text-secondary">{question.title || "this question"}</span> ({getQuestionTypeDef(question.type).label})
            </p>
          </div>
        );
      })}
      <button onClick={addRule} className="text-sm font-medium text-accent hover:underline">
        + Add condition
      </button>
    </div>
  );
}
