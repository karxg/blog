import { describe, it, expect } from "vitest";
import { sanitizeMetadata, questionTypeSchema } from "@shared/validation";
import { QUESTION_TYPES } from "@shared/questionTypes";

describe("questionTypeSchema", () => {
  it("accepts every type registered in QUESTION_TYPES (regression: this schema used to drift out of sync)", () => {
    for (const type of Object.keys(QUESTION_TYPES)) {
      expect(questionTypeSchema.safeParse(type).success).toBe(true);
    }
  });

  it("rejects an unknown type", () => {
    expect(questionTypeSchema.safeParse("not_a_real_type").success).toBe(false);
  });
});

describe("sanitizeMetadata", () => {
  it("returns null for undefined input", () => {
    expect(sanitizeMetadata(undefined)).toBeNull();
  });

  it("keeps allowlisted utm_* and hidden_* keys", () => {
    expect(sanitizeMetadata({ utm_source: "newsletter", hidden_user_id: "42" })).toEqual({
      utm_source: "newsletter",
      hidden_user_id: "42",
    });
  });

  it("drops keys outside the allowlist", () => {
    expect(sanitizeMetadata({ utm_source: "x", evil_key: "y", password: "z" })).toEqual({ utm_source: "x" });
  });

  it("returns null when nothing survives the allowlist", () => {
    expect(sanitizeMetadata({ evil_key: "y" })).toBeNull();
  });

  it("caps the number of keys", () => {
    const input: Record<string, string> = {};
    for (let i = 0; i < 30; i++) input[`hidden_field_${i}`] = String(i);
    const result = sanitizeMetadata(input);
    expect(Object.keys(result ?? {})).toHaveLength(20);
  });
});
