import { describe, it, expect } from "vitest";
import { parseCSV } from "../../utils/dataTransform/parseCSV";

describe("parseCSV", () => {
  it("should parse comma-separated numbers correctly", () => {
    expect(parseCSV("1,2,3")).toEqual([1, 2, 3]);
  });

  it("should ignore whitespace", () => {
    expect(parseCSV(" 1,  2, 3 ")).toEqual([1, 2, 3]);
  });

  it("should filter out non-numeric entries", () => {
    expect(parseCSV("1,abc,3")).toEqual([1, 3]);
  });

  it("should return empty array for null/undefined/non-strings", () => {
    expect(parseCSV(null)).toEqual([]);
    expect(parseCSV(undefined)).toEqual([]);
    expect(parseCSV(123 as any)).toEqual([]);
  });
});
