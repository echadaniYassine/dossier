import { describe, expect, it } from "vitest";
import { suggestTarget } from "./suggest-target";

describe("suggestTarget", () => {
  it("suggests the next preset with some headroom", () => {
    expect(suggestTarget(300_000)).toBe(500_000);
    expect(suggestTarget(950_000)).toBe(2_000_000);
  });

  it("rounds up to whole MB above the presets", () => {
    expect(suggestTarget(6_000_000)).toBe(7_000_000);
  });
});