import { describe, expect, it } from "vitest";
import { layoutPage, PAGE_SIZES } from "./page-layout";

const settings = (overrides) => ({ pageSize: "a4", orientation: "auto", margin: "none", ...overrides });

describe("layoutPage", () => {
  it("turns an A4 page sideways for a landscape photo in auto mode", () => {
    const box = layoutPage(settings(), 4000, 3000);
    expect(box.pageWidth).toBe(PAGE_SIZES.a4.height);
    expect(box.pageHeight).toBe(PAGE_SIZES.a4.width);
  });

  it("respects a forced orientation", () => {
    const box = layoutPage(settings({ orientation: "portrait" }), 4000, 3000);
    expect(box.pageWidth).toBe(PAGE_SIZES.a4.width);
  });

  it("keeps the image ratio, centers it and stays inside the margins", () => {
    const box = layoutPage(settings({ margin: "medium", orientation: "portrait" }), 4000, 3000);
    expect(box.width / box.height).toBeCloseTo(4 / 3);
    expect(box.x).toBeCloseTo((box.pageWidth - box.width) / 2);
    expect(box.x).toBeGreaterThanOrEqual(48);
    expect(box.y).toBeGreaterThanOrEqual(48);
  });

  it("'fit to image' gives the page the image's shape", () => {
    const box = layoutPage(settings({ pageSize: "fit" }), 1000, 2000);
    expect(box.pageWidth / box.pageHeight).toBeCloseTo(0.5);
    expect(box.x).toBeCloseTo(0);
  });
});