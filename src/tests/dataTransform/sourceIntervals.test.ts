import { describe, it, expect } from "vitest";
import { SOURCE_INTERVALS } from "../../utils/dataTransform/sourceIntervals";

describe("SOURCE_INTERVALS constant", () => {
  it("should export correct intervals", () => {
    expect(SOURCE_INTERVALS["❤️ Herzfrequenz"]).toBe(30);
    expect(SOURCE_INTERVALS["🫁 Blutsauerstoff (SpO2)"]).toBe(60);
    expect(SOURCE_INTERVALS["🚶 Schritte"]).toBe(60);
  });
});
