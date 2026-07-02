import { describe, expect, it } from "vitest";
import { clampPage, pickDominantPage } from "./page-sync";
import { readVisibleTextColor } from "./pdf-text-layer";

describe("clampPage", () => {
  it("clamps within bounds", () => {
    expect(clampPage(0, 5)).toBe(1);
    expect(clampPage(3, 5)).toBe(3);
    expect(clampPage(9, 5)).toBe(5);
    expect(clampPage(2.7, 5)).toBe(3);
  });

  it("returns 1 for invalid input", () => {
    expect(clampPage(NaN, 5)).toBe(1);
    expect(clampPage(2, 0)).toBe(1);
  });
});

describe("pickDominantPage", () => {
  it("returns the page with highest visibility ratio", () => {
    expect(
      pickDominantPage([
        { pageNumber: 1, ratio: 0.2 },
        { pageNumber: 2, ratio: 0.7 },
        { pageNumber: 3, ratio: 0.1 },
      ])
    ).toBe(2);
  });

  it("returns null when nothing is meaningfully visible", () => {
    expect(
      pickDominantPage([
        { pageNumber: 1, ratio: 0.05 },
        { pageNumber: 2, ratio: 0.02 },
      ])
    ).toBeNull();
  });

  it("returns null for empty input", () => {
    expect(pickDominantPage([])).toBeNull();
  });
});

describe("readVisibleTextColor", () => {
  it("replaces transparent PDF.js text color", () => {
    const style = { color: "transparent" } as CSSStyleDeclaration;
    expect(readVisibleTextColor(style)).toBe("#111827");
  });

  it("keeps visible colors", () => {
    const style = { color: "rgb(255, 0, 0)" } as CSSStyleDeclaration;
    expect(readVisibleTextColor(style)).toBe("rgb(255, 0, 0)");
  });
});
