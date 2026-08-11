import type { CSSProperties } from "react";
import type { FontPairing, RadiusStyle, ThemeConfig } from "@shared/types";

const FONT_STACKS: Record<FontPairing, { heading: string; body: string }> = {
  inter: {
    heading: '"Inter var", Inter, -apple-system, BlinkMacSystemFont, sans-serif',
    body: '"Inter var", Inter, -apple-system, BlinkMacSystemFont, sans-serif',
  },
  fraunces: {
    heading: '"Fraunces", ui-serif, Georgia, serif',
    body: '"Inter var", Inter, -apple-system, BlinkMacSystemFont, sans-serif',
  },
  "instrument-serif": {
    heading: '"Instrument Serif", ui-serif, Georgia, serif',
    body: '"Inter var", Inter, -apple-system, BlinkMacSystemFont, sans-serif',
  },
  mono: {
    heading: 'ui-monospace, "SF Mono", "Cascadia Code", Menlo, Consolas, monospace',
    body: 'ui-monospace, "SF Mono", "Cascadia Code", Menlo, Consolas, monospace',
  },
};

const RADIUS_SCALE: Record<RadiusStyle, { card: string; control: string }> = {
  sharp: { card: "12px", control: "6px" },
  soft: { card: "24px", control: "12px" },
  round: { card: "32px", control: "20px" },
};

/**
 * Turns a project's ThemeConfig into CSS custom properties, applied on a
 * wrapper around the respondent experience so every questionnaire can carry
 * its own color, type, radius, and card treatment (PRD section 56 /
 * personalization feedback) without any component hard-coding a look.
 */
export function themeToCssVars(theme: ThemeConfig): CSSProperties {
  const fonts = FONT_STACKS[theme.fontPairing] ?? FONT_STACKS.inter;
  const radius = RADIUS_SCALE[theme.radius] ?? RADIUS_SCALE.soft;

  return {
    "--accent": theme.accentColor,
    "--accent-hover": theme.accentColor,
    "--accent-contrast": pickContrastColor(theme.accentColor),
    "--background": theme.backgroundColor,
    "--text-primary": theme.textColor,
    "--card-color": theme.cardColor || theme.backgroundColor,
    "--font-heading": fonts.heading,
    "--font-body": fonts.body,
    "--card-radius": radius.card,
    "--control-radius": radius.control,
    fontFamily: "var(--font-body)",
  } as CSSProperties;
}

/** Simple luminance check so accent-colored buttons keep readable text regardless of preset. */
function pickContrastColor(hex: string): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return "#ffffff";
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? "#1a1a18" : "#ffffff";
}
