import { describe, it, expect } from "vitest";
import { extractAvailableDates } from "../../utils/dataTransform/extractAvailableDates";
import type { DataSources } from "../../types/models";

describe("extractAvailableDates", () => {
  it("should extract unique date strings correctly from multiple sources and row keys", () => {
    const sources: DataSources = {
      s1: {
        type: "json",
        columns: ["datum"],
        rows: [{ datum: "2026-06-01" }, { datum: "2026-06-02" }],
        fileName: "s1",
      },
      s2: {
        type: "json",
        columns: ["date_str"],
        rows: [{ date_str: "2026-06-02" }, { date_str: "2026-06-03" }],
        fileName: "s2",
      },
      s3: {
        type: "json",
        columns: ["zeitpunkt"],
        rows: [
          { zeitpunkt: "2026-06-04 12:00" },
          { zeitpunkt: 12345 as any },
          {}, // triggers undefined fallback
          { zeitpunkt: "2026" }, // length < 10 branch
        ],
        fileName: "s3",
      },
    };

    const dates = extractAvailableDates(sources);
    expect(dates).toEqual(["2026-06-01", "2026-06-02", "2026-06-03", "2026-06-04"]);
  });
});
