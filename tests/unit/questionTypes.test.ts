import { describe, it, expect } from "vitest";
import { getQuestionTypeDef } from "@shared/questionTypes";

describe("rating question", () => {
  const def = getQuestionTypeDef("rating");

  it("rejects an empty value when required", () => {
    expect(def.validate(undefined, { scale: 5 }, true).valid).toBe(false);
  });

  it("accepts an empty value when optional", () => {
    expect(def.validate(undefined, { scale: 5 }, false).valid).toBe(true);
  });

  it("rejects a value outside the configured scale", () => {
    expect(def.validate(6, { scale: 5 }, true).valid).toBe(false);
    expect(def.validate(0, { scale: 5 }, true).valid).toBe(false);
  });

  it("accepts a value within the scale", () => {
    expect(def.validate(4, { scale: 5 }, true).valid).toBe(true);
  });

  it("serializes to value_number", () => {
    expect(def.serialize(4)).toEqual({ valueText: null, valueNumber: 4, valueJson: null });
  });

  it("displays as 'n / scale'", () => {
    expect(def.display({ valueText: null, valueNumber: 4, valueJson: null }, { scale: 5 })).toBe("4 / 5");
    expect(def.display({ valueText: null, valueNumber: null, valueJson: null }, { scale: 5 })).toBe("—");
  });
});

describe("multiple_choice question", () => {
  const def = getQuestionTypeDef("multiple_choice");
  const config = { options: [{ id: "a", label: "Content" }, { id: "b", label: "Speaker" }], allowMultiple: false };
  const multiConfig = { ...config, allowMultiple: true };

  it("rejects an option id that isn't in the config", () => {
    expect(def.validate("z", config, true).valid).toBe(false);
  });

  it("accepts a valid single selection", () => {
    expect(def.validate("a", config, true).valid).toBe(true);
  });

  it("requires at least one selection for multi-select when required", () => {
    expect(def.validate([], multiConfig, true).valid).toBe(false);
    expect(def.validate(["a"], multiConfig, true).valid).toBe(true);
  });

  it("serializes single selection to value_text and multi to value_json", () => {
    expect(def.serialize("a")).toEqual({ valueText: "a", valueNumber: null, valueJson: null });
    expect(def.serialize(["a", "b"])).toEqual({ valueText: null, valueNumber: null, valueJson: ["a", "b"] });
  });

  it("displays option labels, not raw ids", () => {
    expect(def.display({ valueText: "a", valueNumber: null, valueJson: null }, config)).toBe("Content");
    expect(def.display({ valueText: null, valueNumber: null, valueJson: ["a", "b"] }, config)).toBe("Content, Speaker");
  });
});

describe("yes_no question", () => {
  const def = getQuestionTypeDef("yes_no");

  it("only accepts yes/no", () => {
    expect(def.validate("yes", {}, true).valid).toBe(true);
    expect(def.validate("maybe", {}, true).valid).toBe(false);
  });
});

describe("nps question", () => {
  const def = getQuestionTypeDef("nps");

  it("accepts 0-10", () => {
    expect(def.validate(0, {}, true).valid).toBe(true);
    expect(def.validate(10, {}, true).valid).toBe(true);
    expect(def.validate(11, {}, true).valid).toBe(false);
    expect(def.validate(-1, {}, true).valid).toBe(false);
  });
});

describe("email question", () => {
  const def = getQuestionTypeDef("email");

  it("validates email format", () => {
    expect(def.validate("not-an-email", {}, true).valid).toBe(false);
    expect(def.validate("person@example.com", {}, true).valid).toBe(true);
  });

  it("normalizes to lowercase on serialize", () => {
    expect(def.serialize("Person@Example.com")).toEqual({ valueText: "person@example.com", valueNumber: null, valueJson: null });
  });
});

describe("short_text question", () => {
  const def = getQuestionTypeDef("short_text");

  it("enforces max length", () => {
    expect(def.validate("a".repeat(10), { maxLength: 5 }, true).valid).toBe(false);
    expect(def.validate("a".repeat(5), { maxLength: 5 }, true).valid).toBe(true);
  });

  it("enforces min length when configured", () => {
    expect(def.validate("ab", { minLength: 3 }, true).valid).toBe(false);
  });
});

describe("statement question", () => {
  const def = getQuestionTypeDef("statement");

  it("is never answerable and always valid", () => {
    expect(def.isAnswerable).toBe(false);
    expect(def.validate(undefined, {}, true).valid).toBe(true);
  });
});

describe("ranking question", () => {
  const def = getQuestionTypeDef("ranking");
  const config = { options: [{ id: "a", label: "A" }, { id: "b", label: "B" }, { id: "c", label: "C" }] };

  it("rejects an empty value when required", () => {
    expect(def.validate(undefined, config, true).valid).toBe(false);
  });

  it("accepts an empty value when optional", () => {
    expect(def.validate(undefined, config, false).valid).toBe(true);
  });

  it("rejects a partial ranking (missing an option)", () => {
    expect(def.validate(["a", "b"], config, true).valid).toBe(false);
  });

  it("rejects a ranking with an unknown option id", () => {
    expect(def.validate(["a", "b", "z"], config, true).valid).toBe(false);
  });

  it("rejects a ranking with a duplicate option id", () => {
    expect(def.validate(["a", "a", "b"], config, true).valid).toBe(false);
  });

  it("accepts a full permutation in any order", () => {
    expect(def.validate(["c", "a", "b"], config, true).valid).toBe(true);
  });

  it("serializes to value_json as the ordered array", () => {
    expect(def.serialize(["c", "a", "b"])).toEqual({ valueText: null, valueNumber: null, valueJson: ["c", "a", "b"] });
  });

  it("displays as a numbered, labeled list in order", () => {
    expect(def.display({ valueText: null, valueNumber: null, valueJson: ["b", "a"] }, config)).toBe("1. B, 2. A");
  });
});

describe("phone question", () => {
  const def = getQuestionTypeDef("phone");

  it("accepts common phone formats", () => {
    expect(def.validate("+1 (555) 123-4567", {}, true).valid).toBe(true);
    expect(def.validate("555-123-4567", {}, true).valid).toBe(true);
  });

  it("rejects letters or garbage input", () => {
    expect(def.validate("not-a-phone-number", {}, true).valid).toBe(false);
    expect(def.validate("abc", {}, true).valid).toBe(false);
  });

  it("rejects an empty value when required, accepts when optional", () => {
    expect(def.validate("", {}, true).valid).toBe(false);
    expect(def.validate("", {}, false).valid).toBe(true);
  });
});
