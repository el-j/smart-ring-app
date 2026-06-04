import { describe, it, expect } from "vitest";
import { expandStepDetailRow } from "../../utils/dataTransform/expandStepDetailRow";

describe("expandStepDetailRow", () => {
  it("should expand step details correctly", () => {
    const row = {
      date_str: "2026-06-02",
      interval: 3600, // 60 min
      index_str: "8,9",
      counts: "1500,2000",
      miles: "1000,1400",
      calories: "50000,80000",
    };
    const res = expandStepDetailRow(row);
    expect(res.length).toBe(2);
    expect(res[0]).toEqual({
      zeitpunkt: "2026-06-02 08:00",
      datum: "2026-06-02",
      schritte: 1500,
      distanz_m: 1000,
      kalorien: 50,
    });
  });
});
