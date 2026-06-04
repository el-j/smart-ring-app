import { describe, it, expect } from "vitest";
import { expandStepTotal } from "../../utils/dataTransform/expandStepTotal";

describe("expandStepTotal", () => {
  it("should transform raw step total rows correctly", () => {
    const rows = [
      {
        date_str: "2026-06-02",
        step: 3500,
        distance: 2400,
        calorie: 130000,
      },
    ];
    const res = expandStepTotal(rows);
    expect(res.length).toBe(1);
    expect(res[0]).toEqual({
      datum: "2026-06-02",
      schritte_gesamt: 3500,
      distanz_m: 2400,
      kalorien: 130,
    });
  });
});
