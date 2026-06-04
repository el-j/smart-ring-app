import { describe, it, expect } from "vitest";
import { expandBloodOxygenRow } from "../../utils/dataTransform/expandBloodOxygenRow";

describe("expandBloodOxygenRow", () => {
  it("should expand valid SpO2 arrays correctly", () => {
    const row = {
      date_str: "2026-06-02",
      min_array: "[90,92]",
      max_array: "[96,98]",
    };
    const res = expandBloodOxygenRow(row);
    expect(res.length).toBe(2);
    expect(res[0]).toEqual({
      zeitpunkt: "2026-06-02 00:00",
      datum: "2026-06-02",
      spo2_prozent: 93,
      spo2_min: 90,
      spo2_max: 96,
    });
  });

  it("should skip empty/zero averages", () => {
    const row = {
      date_str: "2026-06-02",
      min_array: "[0]",
      max_array: "[0]",
    };
    const res = expandBloodOxygenRow(row);
    expect(res.length).toBe(0);
  });
});
