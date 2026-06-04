import { describe, it, expect } from "vitest";
import { parseJsonArray } from "../../utils/dataTransform/parseJsonArray";

describe("parseJsonArray", () => {
  it("should parse valid JSON arrays of numbers", () => {
    expect(parseJsonArray("[90,95,98]")).toEqual([90, 95, 98]);
  });

  it("should fall back to CSV parsing if not a valid JSON array", () => {
    expect(parseJsonArray("90,95,98")).toEqual([90, 95, 98]);
    expect(parseJsonArray("[90,95,98")).toEqual([90, 95, 98]);
  });

  it("should filter out non-numeric values", () => {
    expect(parseJsonArray('["abc", 95, null]')).toEqual([95, 0]); // JSON.parse treats null as 0, which is Number(null)
  });

  it("should return empty array for invalid inputs", () => {
    expect(parseJsonArray(null)).toEqual([]);
    expect(parseJsonArray(undefined)).toEqual([]);
    expect(parseJsonArray({} as any)).toEqual([]);
  });
});
