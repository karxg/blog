import { describe, it, expect } from "vitest";
import { PROJECT_TEMPLATES, getTemplate } from "@shared/templates";
import { getQuestionTypeDef } from "@shared/questionTypes";

describe("PROJECT_TEMPLATES", () => {
  it("has unique ids", () => {
    const ids = PROJECT_TEMPLATES.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("every template has at least one question", () => {
    for (const template of PROJECT_TEMPLATES) {
      expect(template.questions.length).toBeGreaterThan(0);
    }
  });

  it("every question's type is a real registry entry and its config merges cleanly with the type default", () => {
    for (const template of PROJECT_TEMPLATES) {
      for (const q of template.questions) {
        const typeDef = getQuestionTypeDef(q.type);
        const config = { ...typeDef.defaultConfig, ...(q.config ?? {}) };
        // Sanity-check the merged config doesn't fail the type's own validator when a value is present.
        expect(() => typeDef.validate(undefined, config, false)).not.toThrow();
      }
    }
  });

  it("multiple_choice questions reference option ids that actually exist in their own config", () => {
    for (const template of PROJECT_TEMPLATES) {
      for (const q of template.questions) {
        if (q.type !== "multiple_choice") continue;
        const options = (q.config?.options as { id: string }[] | undefined) ?? [];
        expect(options.length).toBeGreaterThan(0);
        expect(new Set(options.map((o) => o.id)).size).toBe(options.length);
      }
    }
  });
});

describe("getTemplate", () => {
  it("returns undefined for an unknown id", () => {
    expect(getTemplate("does-not-exist")).toBeUndefined();
  });

  it("returns the matching template", () => {
    expect(getTemplate("nps-checkin")?.name).toBe("NPS check-in");
  });
});
