import { describe, it, expect } from "vitest";
import { expandSportRow } from "../../utils/dataTransform/expandSportRow";

describe("expandSportRow", () => {
  it("should expand exercises with empty heart rates correctly", () => {
    const row = {
      date_str: "2026-06-02",
      sport_type: 1, // Laufen
      duration: 30,
      distance: 5000,
      calories: 300000,
      steps: 4000,
      avg_rate: 130,
    };
    const res = expandSportRow(row);
    expect(res.length).toBe(1);
    expect(res[0]).toEqual({
      datum: "2026-06-02",
      sportart: "Laufen",
      dauer_min: 30,
      distanz_m: 5000,
      kalorien: 300,
      schritte: 4000,
      avg_herzfrequenz: 130,
    });
  });

  it("should expand exercises with heart rate series correctly", () => {
    const row = {
      date_str: "2026-06-02",
      sport_type: 2, // Gehen
      rate_value: "110,120",
      start_time: 1780441200,
    };
    const res = expandSportRow(row);
    expect(res.length).toBe(2);
    expect(res[0].sportart).toBe("Gehen");
    expect(res[0].herzfrequenz_bpm).toBe(110);
    expect(res[1].herzfrequenz_bpm).toBe(120);
  });
});
