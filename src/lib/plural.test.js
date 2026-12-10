import { describe, expect, it } from "vitest";
import { plural } from "./plural";

const files = { zero: "zero", one: "one", two: "two", few: "{count} few", many: "{count} many", other: "{count} other" };

describe("plural", () => {
  it("picks the six Arabic forms", () => {
    expect([0, 1, 2, 3, 11, 100].map((n) => plural(files, n, "ar"))).toEqual([
      "zero", "one", "two", "3 few", "11 many", "100 other",
    ]);
  });

  it("falls back to other when a language has no such form", () => {
    expect(plural({ one: "{count} file", other: "{count} files" }, 0, "ar")).toBe("0 files");
  });
});