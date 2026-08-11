import { describe, it, expect } from "vitest";
import { slugify } from "@shared/utils";
import { csvEscape, toCsv } from "@worker/lib/csv";
import { hashPassword, verifyPassword } from "@worker/lib/password";

describe("slugify", () => {
  it("lowercases and hyphenates", () => {
    expect(slugify("Workshop Feedback")).toBe("workshop-feedback");
  });

  it("strips punctuation", () => {
    expect(slugify("What's up?!")).toBe("whats-up");
  });

  it("collapses repeated whitespace/hyphens", () => {
    expect(slugify("  a    b -- c  ")).toBe("a-b-c");
  });
});

describe("csv helpers", () => {
  it("quotes fields containing commas, quotes, or newlines", () => {
    expect(csvEscape("plain")).toBe("plain");
    expect(csvEscape("has,comma")).toBe('"has,comma"');
    expect(csvEscape('has"quote')).toBe('"has""quote"');
    expect(csvEscape("line\nbreak")).toBe('"line\nbreak"');
  });

  it("builds a CRLF-joined CSV with a header row", () => {
    const csv = toCsv(["a", "b"], [["1", "2"]]);
    expect(csv).toBe("a,b\r\n1,2\r\n");
  });
});

describe("password hashing", () => {
  it("verifies a correct password and rejects an incorrect one", async () => {
    const hash = await hashPassword("correct horse battery staple");
    expect(await verifyPassword("correct horse battery staple", hash)).toBe(true);
    expect(await verifyPassword("wrong password", hash)).toBe(false);
  });

  it("produces a different hash each time (random salt)", async () => {
    const a = await hashPassword("same password");
    const b = await hashPassword("same password");
    expect(a).not.toBe(b);
  });
});
