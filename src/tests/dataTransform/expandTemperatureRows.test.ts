import { describe, it, expect } from "vitest";
import { expandTemperatureRows } from "../../utils/dataTransform/expandTemperatureRows";

describe("expandTemperatureRows", () => {
  it("should expand temperature rows successfully", () => {
    const rows = [
      {
        date_str: "2026-06-02",
        min: 60,
        temperature: 365, // 36.5 °C
      },
    ];
    const res = expandTemperatureRows(rows);
    expect(res.length).toBe(1);
    expect(res[0]).toEqual({
      zeitpunkt: "2026-06-02 01:00",
      datum: "2026-06-02",
      temperatur_celsius: 36.5,
    });
  });
});
