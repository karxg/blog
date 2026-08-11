import { useEffect, useRef } from "react";
import type { QuestionType } from "@shared/types";
import { QUESTION_TYPES, QUESTION_TYPE_ORDER } from "@shared/questionTypes";

const TYPE_ICONS: Record<QuestionType, string> = {
  rating: "★",
  multiple_choice: "☰",
  yes_no: "◐",
  nps: "0–10",
  short_text: "Aa",
  long_text: "¶",
  email: "@",
  number: "#",
  slider: "—○—",
  date: "📅",
  statement: "ℹ",
  ranking: "1-2-3",
  phone: "☎",
};

export function AddQuestionDialog({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (type: QuestionType) => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === ref.current && onClose()}
      className="rounded-xl border border-border bg-surface p-0 text-text-primary shadow-xl backdrop:bg-black/40 open:animate-fade-in"
    >
      <div className="w-[min(90vw,480px)] p-5">
        <h2 className="mb-4 text-base font-semibold">Add a question</h2>
        <div className="grid grid-cols-2 gap-2">
          {QUESTION_TYPE_ORDER.map((type) => (
            <button
              key={type}
              onClick={() => {
                onPick(type);
                onClose();
              }}
              className="flex items-center gap-3 rounded-lg border border-border-strong px-3 py-3 text-left transition-colors hover:bg-surface-hover"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-surface-hover text-sm">{TYPE_ICONS[type]}</span>
              <span className="text-sm font-medium">{QUESTION_TYPES[type].label}</span>
            </button>
          ))}
        </div>
      </div>
    </dialog>
  );
}
