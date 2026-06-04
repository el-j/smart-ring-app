import { describe, it, expect } from "vitest";
import { filterRowsByDate } from "../../utils/dataTransform/filterRowsByDate";

describe("filterRowsByDate", () => {
  it("should filter rows by date correctly using various fields", () => {
    const rows = [
      { datum: "2026-06-02" },
      { date_str: "2026-06-02" },
      { zeitpunkt: "2026-06-02 12:00" },
      { datum: "2026-06-03" }, // other date
      {}, // no date fields
    ];
    const result = filterRowsByDate(rows, "2026-06-02");
    expect(result.length).toBe(3);
  });
});
