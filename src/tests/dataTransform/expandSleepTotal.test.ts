import { describe, it, expect } from "vitest";
import { expandSleepTotal } from "../../utils/dataTransform/expandSleepTotal";

describe("expandSleepTotal", () => {
  it("should format raw sleep totals correctly", () => {
    const rows = [
      {
        date_str: "2026-06-02",
        total_sleep: 18000, // 300 min
        deep_sleep: 7200, // 120 min
        light_sleep: 5400, // 90 min
        rapid_sleep: 3600, // 60 min
        awake: 1800, // 30 min
        start_time: 1780441200,
        end_time: 1780459200,
      },
    ];
    const res = expandSleepTotal(rows);
    expect(res.length).toBe(1);
    expect(res[0]).toEqual({
      datum: "2026-06-02",
      schlafzeit_gesamt_min: 300,
      tiefschlaf_min: 120,
      leichtschlaf_min: 90,
      rem_schlaf_min: 60,
      wachphasen_min: 30,
      einschlafzeit: expect.any(String),
      aufwachzeit: expect.any(String),
    });
  });
});
