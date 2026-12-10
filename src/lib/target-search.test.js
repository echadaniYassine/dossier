import { describe, expect, it } from "vitest";
import { findBestSettings } from "./target-search";

// A fake encoder: size grows with quality and with the square of the pixel size.
const fakeMeasure = (calls = []) => async ({ maxSide, quality }) => {
  calls.push({ maxSide, quality });
  return Math.round(quality * (maxSide / 1000) ** 2 * 200_000);
};

describe("findBestSettings", () => {
  it("keeps the best settings when they already fit", async () => {
    const calls = [];
    const result = await findBestSettings(fakeMeasure(calls), 10_000_000);
    expect(result).toMatchObject({ reached: true, maxSide: 2400, quality: 0.9 });
    expect(calls).toHaveLength(1);
  });

  it("finds a quality that fits, as high as possible", async () => {
    const target = 600_000; // at 2400 px: fits below quality ≈ 0.52
    const result = await findBestSettings(fakeMeasure(), target);
    expect(result.reached).toBe(true);
    expect(result.maxSide).toBe(2400);
    expect(result.bytes).toBeLessThanOrEqual(target);
    expect(result.quality).toBeGreaterThan(0.45);
  });

  it("goes down in pixel size when the lowest quality is still too big", async () => {
    const result = await findBestSettings(fakeMeasure(), 300_000);
    expect(result.reached).toBe(true);
    expect(result.maxSide).toBeLessThan(2400);
    expect(result.bytes).toBeLessThanOrEqual(300_000);
  });

  it("reports when the target can't be reached, with the smallest size seen", async () => {
    const result = await findBestSettings(fakeMeasure(), 1_000);
    expect(result.reached).toBe(false);
    expect(result.smallestBytes).toBe(Math.round(0.4 * 1.1 ** 2 * 200_000));
  });

  it("never returns a result above the target", async () => {
    for (const target of [150_000, 250_000, 400_000, 700_000, 1_100_000]) {
      const result = await findBestSettings(fakeMeasure(), target);
      if (result.reached) expect(result.bytes).toBeLessThanOrEqual(target);
    }
  });
});