import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  darkMode: ["class"],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        surface: "var(--surface)",
        "surface-hover": "var(--surface-hover)",
        "text-primary": "var(--text-primary)",
        "text-secondary": "var(--text-secondary)",
        "text-tertiary": "var(--text-tertiary)",
        border: "var(--border)",
        "border-strong": "var(--border-strong)",
        accent: "var(--accent)",
        "accent-hover": "var(--accent-hover)",
        "accent-contrast": "var(--accent-contrast)",
        success: "var(--success)",
        danger: "var(--danger)",
        warning: "var(--warning)",
      },
      fontFamily: {
        sans: ["Inter var", "Inter", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
        heading: ["var(--font-heading)"],
        body: ["var(--font-body)"],
      },
      borderRadius: {
        sm: "var(--radius-sm)",
        md: "var(--radius-md)",
        lg: "var(--radius-lg)",
        xl: "var(--radius-xl)",
      },
      transitionDuration: {
        fast: "150ms",
        base: "220ms",
        slow: "300ms",
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        "rise-in": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "check-pop": {
          "0%": { transform: "scale(0.6)", opacity: "0" },
          "60%": { transform: "scale(1.08)", opacity: "1" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
        // The incoming card: starts slightly below/behind the stack and settles into place.
        "card-in": {
          "0%": { opacity: "0", transform: "translateY(28px) scale(0.96)" },
          "100%": { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        // The card that was "next in the stack" — peeks up and forward as the top card leaves.
        "card-advance": {
          "0%": { transform: "translateY(14px) scale(0.94)", opacity: "0.6" },
          "100%": { transform: "translateY(0) scale(1)", opacity: "1" },
        },
        "card-exit-up": {
          "0%": { opacity: "1", transform: "translateY(0) scale(1) rotate(0deg)" },
          "100%": { opacity: "0", transform: "translateY(-36px) scale(0.98) rotate(-1.5deg)" },
        },
      },
      animation: {
        "fade-in": "fade-in 220ms ease-out",
        "rise-in": "rise-in 260ms cubic-bezier(0.16, 1, 0.3, 1)",
        "check-pop": "check-pop 320ms cubic-bezier(0.16, 1, 0.3, 1)",
        "card-in": "card-in 380ms cubic-bezier(0.16, 1, 0.3, 1)",
        "card-advance": "card-advance 380ms cubic-bezier(0.16, 1, 0.3, 1)",
        "card-exit-up": "card-exit-up 220ms cubic-bezier(0.4, 0, 1, 1)",
      },
    },
  },
  plugins: [],
} satisfies Config;
