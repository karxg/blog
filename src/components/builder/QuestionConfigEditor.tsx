import type { QuestionType } from "@shared/types";
import { Input } from "@/components/ui/Input";
import { Toggle } from "@/components/ui/Toggle";
import { newId } from "@shared/utils";

interface ConfigEditorProps {
  config: Record<string, unknown>;
  onChange: (config: Record<string, unknown>) => void;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-medium text-text-secondary">{label}</label>
      {children}
    </div>
  );
}

function RatingConfigFields({ config, onChange }: ConfigEditorProps) {
  const scale = Number(config.scale ?? 5);
  const style = String(config.style ?? "numbers");
  return (
    <div className="space-y-4">
      <Field label="Scale">
        <select
          value={scale}
          onChange={(e) => onChange({ ...config, scale: Number(e.target.value) })}
          className="h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
        >
          <option value={5}>1–5</option>
          <option value={7}>1–7</option>
          <option value={10}>1–10</option>
        </select>
      </Field>
      <Field label="Style">
        <select
          value={style}
          onChange={(e) => onChange({ ...config, style: e.target.value })}
          className="h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
        >
          <option value="numbers">Numbers</option>
          <option value="stars">Stars</option>
          <option value="emoji">Emoji</option>
        </select>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Low label">
          <Input
            value={String(config.lowLabel ?? "")}
            onChange={(e) => onChange({ ...config, lowLabel: e.target.value })}
            placeholder="Not useful"
          />
        </Field>
        <Field label="High label">
          <Input
            value={String(config.highLabel ?? "")}
            onChange={(e) => onChange({ ...config, highLabel: e.target.value })}
            placeholder="Extremely useful"
          />
        </Field>
      </div>
    </div>
  );
}

/** Shared by any question type whose config is `{ options: ChoiceOption[] }` (multiple_choice, ranking). */
function OptionsListEditor({
  options,
  onChange,
}: {
  options: { id: string; label: string }[];
  onChange: (options: { id: string; label: string }[]) => void;
}) {
  function updateOption(id: string, label: string) {
    onChange(options.map((o) => (o.id === id ? { ...o, label } : o)));
  }
  function addOption() {
    onChange([...options, { id: newId("opt"), label: `Option ${options.length + 1}` }]);
  }
  function removeOption(id: string) {
    onChange(options.filter((o) => o.id !== id));
  }

  return (
    <Field label="Options">
      <div className="space-y-2">
        {options.map((opt) => (
          <div key={opt.id} className="flex items-center gap-2">
            <Input value={opt.label} onChange={(e) => updateOption(opt.id, e.target.value)} className="h-9" />
            <button
              onClick={() => removeOption(opt.id)}
              aria-label="Remove option"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-text-tertiary hover:bg-surface-hover hover:text-danger"
            >
              ✕
            </button>
          </div>
        ))}
        <button onClick={addOption} className="text-sm font-medium text-accent hover:underline">
          + Add option
        </button>
      </div>
    </Field>
  );
}

function ChoiceConfigFields({ config, onChange }: ConfigEditorProps) {
  const options = (config.options as { id: string; label: string }[] | undefined) ?? [];
  const allowMultiple = Boolean(config.allowMultiple);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-text-secondary">Allow multiple selections</span>
        <Toggle checked={allowMultiple} onChange={(v) => onChange({ ...config, allowMultiple: v })} />
      </div>
      <OptionsListEditor options={options} onChange={(next) => onChange({ ...config, options: next })} />
    </div>
  );
}

function RankingConfigFields({ config, onChange }: ConfigEditorProps) {
  const options = (config.options as { id: string; label: string }[] | undefined) ?? [];
  return (
    <div className="space-y-4">
      <OptionsListEditor options={options} onChange={(next) => onChange({ ...config, options: next })} />
      <p className="text-xs text-text-tertiary">Respondents will reorder these into their preferred ranking using up/down controls.</p>
    </div>
  );
}

function SliderConfigFields({ config, onChange }: ConfigEditorProps) {
  return (
    <div className="grid grid-cols-3 gap-3">
      <Field label="Min">
        <Input type="number" value={Number(config.min ?? 0)} onChange={(e) => onChange({ ...config, min: Number(e.target.value) })} />
      </Field>
      <Field label="Max">
        <Input type="number" value={Number(config.max ?? 10)} onChange={(e) => onChange({ ...config, max: Number(e.target.value) })} />
      </Field>
      <Field label="Step">
        <Input type="number" value={Number(config.step ?? 1)} onChange={(e) => onChange({ ...config, step: Number(e.target.value) })} />
      </Field>
    </div>
  );
}

function TextConfigFields({ config, onChange }: ConfigEditorProps) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Field label="Placeholder">
        <Input value={String(config.placeholder ?? "")} onChange={(e) => onChange({ ...config, placeholder: e.target.value })} />
      </Field>
      <Field label="Max length">
        <Input
          type="number"
          value={Number(config.maxLength ?? 0)}
          onChange={(e) => onChange({ ...config, maxLength: Number(e.target.value) })}
        />
      </Field>
    </div>
  );
}

function NumberConfigFields({ config, onChange }: ConfigEditorProps) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Field label="Min">
        <Input type="number" value={config.min === undefined ? "" : Number(config.min)} onChange={(e) => onChange({ ...config, min: e.target.value === "" ? undefined : Number(e.target.value) })} />
      </Field>
      <Field label="Max">
        <Input type="number" value={config.max === undefined ? "" : Number(config.max)} onChange={(e) => onChange({ ...config, max: e.target.value === "" ? undefined : Number(e.target.value) })} />
      </Field>
    </div>
  );
}

const CONFIG_EDITORS: Partial<Record<QuestionType, (props: ConfigEditorProps) => React.ReactElement>> = {
  rating: RatingConfigFields,
  multiple_choice: ChoiceConfigFields,
  ranking: RankingConfigFields,
  slider: SliderConfigFields,
  short_text: TextConfigFields,
  long_text: TextConfigFields,
  number: NumberConfigFields,
};

export function QuestionConfigEditor({ type, config, onChange }: { type: QuestionType } & ConfigEditorProps) {
  const Editor = CONFIG_EDITORS[type];
  if (!Editor) return null;
  return (
    <div className="rounded-lg border border-border bg-surface-hover/50 p-4">
      <Editor config={config} onChange={onChange} />
    </div>
  );
}
