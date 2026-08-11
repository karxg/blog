import { useState } from "react";
import type { Project, ThemeConfig, ProjectSettings, FontPairing, RadiusStyle, CardStyle, ButtonStyle } from "@shared/types";
import { Input, Textarea } from "@/components/ui/Input";
import { Toggle } from "@/components/ui/Toggle";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

/** datetime-local inputs work in the browser's local time with no timezone/seconds — convert to/from stored ISO. */
function isoToLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function localInputToIso(local: string): string | null {
  if (!local) return null;
  const d = new Date(local);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

interface PresetDef {
  id: ThemeConfig["preset"];
  label: string;
  blurb: string;
  theme: Omit<ThemeConfig, "preset" | "logoUrl">;
}

const THEME_PRESETS: PresetDef[] = [
  {
    id: "minimal",
    label: "Minimal",
    blurb: "Clean, quiet, gets out of the way",
    theme: { accentColor: "#1a1a18", backgroundColor: "#ffffff", textColor: "#1a1a18", cardColor: "#ffffff", buttonStyle: "solid", fontPairing: "inter", radius: "soft", cardStyle: "elevated", progressStyle: "bar" },
  },
  {
    id: "warm",
    label: "Warm",
    blurb: "Editorial serif, terracotta, soft corners",
    theme: { accentColor: "#b5502e", backgroundColor: "#fbf5ee", textColor: "#2b211b", cardColor: "#fffaf4", buttonStyle: "soft", fontPairing: "fraunces", radius: "round", cardStyle: "flat", progressStyle: "line" },
  },
  {
    id: "dark",
    label: "Dark",
    blurb: "High contrast, confident, night mode",
    theme: { accentColor: "#f3f2ee", backgroundColor: "#131311", textColor: "#f3f2ee", cardColor: "#1b1a17", buttonStyle: "solid", fontPairing: "inter", radius: "soft", cardStyle: "outlined", progressStyle: "bar" },
  },
  {
    id: "editorial",
    label: "Editorial",
    blurb: "Serif display type, sharp corners, ink blue",
    theme: { accentColor: "#1f3a5f", backgroundColor: "#f7f6f2", textColor: "#1a1a18", cardColor: "#ffffff", buttonStyle: "outline", fontPairing: "fraunces", radius: "sharp", cardStyle: "outlined", progressStyle: "count" },
  },
  {
    id: "playful",
    label: "Playful",
    blurb: "Rounded, expressive italic serif, punchy pink",
    theme: { accentColor: "#c2185b", backgroundColor: "#fff8f5", textColor: "#2b211b", cardColor: "#ffffff", buttonStyle: "soft", fontPairing: "instrument-serif", radius: "round", cardStyle: "elevated", progressStyle: "count" },
  },
  {
    id: "mono",
    label: "Mono",
    blurb: "Monospace, terminal-green, technical",
    theme: { accentColor: "#3fb950", backgroundColor: "#0d1117", textColor: "#e6edf3", cardColor: "#161b22", buttonStyle: "outline", fontPairing: "mono", radius: "sharp", cardStyle: "outlined", progressStyle: "line" },
  },
];

type Tab = "general" | "appearance" | "behavior" | "privacy";

export function ProjectSettingsDrawer({
  project,
  onClose,
  onSave,
}: {
  project: Project;
  onClose: () => void;
  onSave: (patch: { name?: string; publicTitle?: string; publicDescription?: string | null; slug?: string; theme?: Partial<ThemeConfig>; settings?: Partial<ProjectSettings> }) => Promise<void>;
}) {
  const [tab, setTab] = useState<Tab>("general");
  const [name, setName] = useState(project.name);
  const [publicTitle, setPublicTitle] = useState(project.publicTitle);
  const [publicDescription, setPublicDescription] = useState(project.publicDescription ?? "");
  const [slug, setSlug] = useState(project.slug);
  const [theme, setTheme] = useState<ThemeConfig>(project.theme);
  const [settings, setSettings] = useState<ProjectSettings>(project.settings);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      await onSave({ name, publicTitle, publicDescription: publicDescription || null, slug, theme, settings });
      onClose();
    } catch {
      setError("Couldn't save settings. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-30 flex justify-end bg-black/30 animate-fade-in" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="flex h-full w-full max-w-md flex-col bg-surface shadow-2xl animate-rise-in">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="text-lg font-semibold text-text-primary">Project settings</h2>
          <button onClick={onClose} aria-label="Close" className="text-text-tertiary hover:text-text-primary">
            ✕
          </button>
        </div>

        <div className="flex gap-1 border-b border-border px-3 pt-2">
          {(["general", "appearance", "behavior", "privacy"] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cn(
                "rounded-t-md px-3 py-2 text-sm font-medium capitalize",
                tab === t ? "border-b-2 border-accent text-text-primary" : "text-text-tertiary hover:text-text-secondary",
              )}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {tab === "general" && (
            <>
              <LabeledField label="Internal project name">
                <Input value={name} onChange={(e) => setName(e.target.value)} />
              </LabeledField>
              <LabeledField label="Public title (shown to respondents)">
                <Input value={publicTitle} onChange={(e) => setPublicTitle(e.target.value)} />
              </LabeledField>
              <LabeledField label="Public description">
                <Textarea value={publicDescription} onChange={(e) => setPublicDescription(e.target.value)} />
              </LabeledField>
              <LabeledField label="URL slug">
                <div className="flex items-center gap-1 text-sm text-text-tertiary">
                  <span className="shrink-0">/f/</span>
                  <Input value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase())} />
                </div>
              </LabeledField>
            </>
          )}

          {tab === "appearance" && (
            <>
              <LabeledField label="Preset — each one is a full look, not just a color">
                <div className="grid grid-cols-2 gap-2.5">
                  {THEME_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      onClick={() => setTheme({ preset: preset.id, ...preset.theme })}
                      className={cn(
                        "rounded-xl border p-3 text-left transition-[border-color,transform] active:scale-[0.98]",
                        theme.preset === preset.id ? "border-accent ring-1 ring-accent" : "border-border-strong hover:bg-surface-hover",
                      )}
                    >
                      <PresetSwatch theme={preset.theme} />
                      <span className="mt-2 block text-sm font-medium text-text-primary">{preset.label}</span>
                      <span className="block text-xs leading-snug text-text-tertiary">{preset.blurb}</span>
                    </button>
                  ))}
                </div>
              </LabeledField>

              <div className="grid grid-cols-2 gap-3">
                <LabeledField label="Accent color">
                  <input
                    type="color"
                    value={theme.accentColor}
                    onChange={(e) => setTheme({ ...theme, accentColor: e.target.value, preset: "custom" })}
                    className="h-10 w-full rounded-lg border border-border-strong"
                  />
                </LabeledField>
                <LabeledField label="Background color">
                  <input
                    type="color"
                    value={theme.backgroundColor}
                    onChange={(e) => setTheme({ ...theme, backgroundColor: e.target.value, preset: "custom" })}
                    className="h-10 w-full rounded-lg border border-border-strong"
                  />
                </LabeledField>
                <LabeledField label="Card color">
                  <input
                    type="color"
                    value={theme.cardColor}
                    onChange={(e) => setTheme({ ...theme, cardColor: e.target.value, preset: "custom" })}
                    className="h-10 w-full rounded-lg border border-border-strong"
                  />
                </LabeledField>
                <LabeledField label="Text color">
                  <input
                    type="color"
                    value={theme.textColor}
                    onChange={(e) => setTheme({ ...theme, textColor: e.target.value, preset: "custom" })}
                    className="h-10 w-full rounded-lg border border-border-strong"
                  />
                </LabeledField>
              </div>

              <LabeledField label="Typeface pairing">
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: "inter", label: "Inter", sample: "Aa", font: "'Inter var', sans-serif" },
                      { id: "fraunces", label: "Fraunces", sample: "Aa", font: "'Fraunces', serif" },
                      { id: "instrument-serif", label: "Instrument", sample: "Aa", font: "'Instrument Serif', serif" },
                      { id: "mono", label: "Mono", sample: "Aa", font: "ui-monospace, monospace" },
                    ] as { id: FontPairing; label: string; sample: string; font: string }[]
                  ).map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setTheme({ ...theme, fontPairing: f.id, preset: "custom" })}
                      className={cn(
                        "flex items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors",
                        theme.fontPairing === f.id ? "border-accent bg-accent/[0.06]" : "border-border-strong hover:bg-surface-hover",
                      )}
                    >
                      <span className="text-xl" style={{ fontFamily: f.font }}>
                        {f.sample}
                      </span>
                      <span className="text-sm font-medium text-text-primary">{f.label}</span>
                    </button>
                  ))}
                </div>
              </LabeledField>

              <LabeledField label="Shape">
                <div className="grid grid-cols-3 gap-2">
                  {(["sharp", "soft", "round"] as RadiusStyle[]).map((r) => (
                    <button
                      key={r}
                      onClick={() => setTheme({ ...theme, radius: r, preset: "custom" })}
                      className={cn(
                        "flex flex-col items-center gap-1.5 rounded-lg border py-2.5 text-xs font-medium capitalize transition-colors",
                        theme.radius === r ? "border-accent bg-accent/[0.06]" : "border-border-strong hover:bg-surface-hover",
                      )}
                    >
                      <span
                        className="h-5 w-8 border-2 border-text-tertiary"
                        style={{ borderRadius: r === "sharp" ? "3px" : r === "soft" ? "8px" : "14px" }}
                      />
                      {r}
                    </button>
                  ))}
                </div>
              </LabeledField>

              <LabeledField label="Card style">
                <div className="grid grid-cols-3 gap-2">
                  {(["elevated", "flat", "outlined"] as CardStyle[]).map((s) => (
                    <button
                      key={s}
                      onClick={() => setTheme({ ...theme, cardStyle: s, preset: "custom" })}
                      className={cn(
                        "rounded-lg border py-2.5 text-xs font-medium capitalize transition-colors",
                        theme.cardStyle === s ? "border-accent bg-accent/[0.06]" : "border-border-strong hover:bg-surface-hover",
                      )}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </LabeledField>

              <LabeledField label="Button style">
                <div className="grid grid-cols-3 gap-2">
                  {(["solid", "outline", "soft"] as ButtonStyle[]).map((s) => (
                    <button
                      key={s}
                      onClick={() => setTheme({ ...theme, buttonStyle: s, preset: "custom" })}
                      className={cn(
                        "rounded-lg border py-2.5 text-xs font-medium capitalize transition-colors",
                        theme.buttonStyle === s ? "border-accent bg-accent/[0.06]" : "border-border-strong hover:bg-surface-hover",
                      )}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </LabeledField>

              <LabeledField label="Progress indicator">
                <select
                  value={theme.progressStyle}
                  onChange={(e) => setTheme({ ...theme, progressStyle: e.target.value as ThemeConfig["progressStyle"] })}
                  className="h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
                >
                  <option value="bar">Bar</option>
                  <option value="count">Count (03 / 07)</option>
                  <option value="line">Subtle line</option>
                  <option value="none">None</option>
                </select>
              </LabeledField>

              <LabeledField label="Logo URL (optional)">
                <Input
                  type="url"
                  placeholder="https://example.com/logo.png"
                  value={theme.logoUrl ?? ""}
                  onChange={(e) => setTheme({ ...theme, logoUrl: e.target.value || undefined })}
                />
              </LabeledField>
            </>
          )}

          {tab === "behavior" && (
            <div className="space-y-4">
              <ToggleRow label="Show progress" checked={settings.showProgress} onChange={(v) => setSettings({ ...settings, showProgress: v })} />
              <ToggleRow
                label="Hide 'Powered by Feedback' badge"
                checked={settings.hidePoweredBy}
                onChange={(v) => setSettings({ ...settings, hidePoweredBy: v })}
              />
              <ToggleRow label="Allow back navigation" checked={settings.allowBack} onChange={(v) => setSettings({ ...settings, allowBack: v })} />
              <ToggleRow label="Auto-advance after selection" checked={settings.autoAdvance} onChange={(v) => setSettings({ ...settings, autoAdvance: v })} />
              <ToggleRow label="Show question numbers" checked={settings.showQuestionNumbers} onChange={(v) => setSettings({ ...settings, showQuestionNumbers: v })} />
              <ToggleRow label="Allow another response" checked={settings.allowAnotherResponse} onChange={(v) => setSettings({ ...settings, allowAnotherResponse: v })} />
              <LabeledField label="Completion message">
                <Input value={settings.completionMessage} onChange={(e) => setSettings({ ...settings, completionMessage: e.target.value })} />
              </LabeledField>
              <LabeledField label="Completion sub-message">
                <Input value={settings.completionSubMessage} onChange={(e) => setSettings({ ...settings, completionSubMessage: e.target.value })} />
              </LabeledField>
              <LabeledField label="Estimated time (minutes)">
                <Input
                  type="number"
                  value={settings.estimatedMinutes ?? ""}
                  onChange={(e) => setSettings({ ...settings, estimatedMinutes: e.target.value === "" ? null : Number(e.target.value) })}
                />
              </LabeledField>
              <LabeledField label="Redirect after submit (optional)">
                <Input
                  type="url"
                  placeholder="https://example.com/thank-you"
                  value={settings.redirectUrl ?? ""}
                  onChange={(e) => setSettings({ ...settings, redirectUrl: e.target.value || null })}
                />
              </LabeledField>

              <div className="border-t border-border pt-4">
                <p className="mb-3 text-sm font-medium text-text-primary">Scheduling &amp; limits</p>
                <div className="grid grid-cols-2 gap-3">
                  <LabeledField label="Opens">
                    <Input
                      type="datetime-local"
                      value={isoToLocalInput(settings.opensAt)}
                      onChange={(e) => setSettings({ ...settings, opensAt: localInputToIso(e.target.value) })}
                    />
                  </LabeledField>
                  <LabeledField label="Closes">
                    <Input
                      type="datetime-local"
                      value={isoToLocalInput(settings.closesAt)}
                      onChange={(e) => setSettings({ ...settings, closesAt: localInputToIso(e.target.value) })}
                    />
                  </LabeledField>
                </div>
                <div className="mt-3">
                  <LabeledField label="Max responses (optional)">
                    <Input
                      type="number"
                      min={1}
                      placeholder="Unlimited"
                      value={settings.maxResponses ?? ""}
                      onChange={(e) => setSettings({ ...settings, maxResponses: e.target.value === "" ? null : Number(e.target.value) })}
                    />
                  </LabeledField>
                </div>
                <p className="mt-2 text-xs text-text-tertiary">
                  Anyone already partway through when a limit or close time hits is still allowed to finish.
                </p>
              </div>
            </div>
          )}

          {tab === "privacy" && (
            <div className="space-y-4">
              <ToggleRow label="Collect email" checked={settings.collectEmail} onChange={(v) => setSettings({ ...settings, collectEmail: v })} />
              <ToggleRow
                label="Require Turnstile verification"
                checked={settings.turnstileEnabled}
                onChange={(v) => setSettings({ ...settings, turnstileEnabled: v })}
              />
              <p className="text-xs text-text-tertiary">
                Responses are always anonymous by default — no account is required to submit feedback.
              </p>
            </div>
          )}

          {error ? <p className="text-sm text-danger">{error}</p> : null}
        </div>

        <div className="flex justify-end gap-3 border-t border-border p-4">
          <Button variant="secondary" onClick={onClose} type="button">
            Cancel
          </Button>
          <Button onClick={handleSave} loading={saving} type="button">
            Save changes
          </Button>
        </div>
      </div>
    </div>
  );
}

function PresetSwatch({ theme }: { theme: Omit<ThemeConfig, "preset" | "logoUrl"> }) {
  const radiusPx = theme.radius === "sharp" ? 4 : theme.radius === "soft" ? 8 : 12;
  return (
    <div className="h-12 w-full overflow-hidden rounded-md border border-border" style={{ background: theme.backgroundColor }}>
      <div className="flex h-full items-center justify-center">
        <div
          className="h-7 w-14"
          style={{
            background: theme.cardColor,
            borderRadius: radiusPx,
            border: theme.cardStyle === "outlined" ? `1.5px solid ${theme.accentColor}` : "1px solid rgba(0,0,0,0.06)",
            boxShadow: theme.cardStyle === "elevated" ? "0 4px 10px -4px rgba(0,0,0,0.35)" : "none",
          }}
        />
        <div className="ml-1.5 h-3 w-3 rounded-full" style={{ background: theme.accentColor }} />
      </div>
    </div>
  );
}

function LabeledField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-text-secondary">{label}</label>
      {children}
    </div>
  );
}

function ToggleRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-text-primary">{label}</span>
      <Toggle checked={checked} onChange={onChange} label={label} />
    </div>
  );
}
