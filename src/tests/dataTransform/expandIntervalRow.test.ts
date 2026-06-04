import { describe, it, expect } from "vitest";
import { expandIntervalRow } from "../../utils/dataTransform/expandIntervalRow";

describe("expandIntervalRow", () => {
  it("should expand non-HRV rows with matching indices correctly", () => {
    const row = {
      date_str: "2026-06-02",
      interval: 5,
      index_str: "0,1,2",
      value: "60,70,80",
    };
    const res = expandIntervalRow(row, "val");
    expect(res.length).toBe(3);
    expect(res[0]).toEqual({ zeitpunkt: "2026-06-02 00:00", datum: "2026-06-02", val: 60 });
  });

  it("should expand non-HRV rows with mismatched indices using sequential indices", () => {
    const row = {
      date_str: "2026-06-02",
      interval: 5,
      index_str: "0",
      value: "60,70",
    };
    const res = expandIntervalRow(row, "val");
    expect(res.length).toBe(2);
    expect(res[0]).toEqual({ zeitpunkt: "2026-06-02 00:00", datum: "2026-06-02", val: 60 });
    expect(res[1]).toEqual({ zeitpunkt: "2026-06-02 00:05", datum: "2026-06-02", val: 70 });
  });

  it("should expand HRV rows taking every other value", () => {
    const row = {
      date_str: "2026-06-02",
      interval: 5,
      index_str: "0,1",
      value: "60,0,70,0",
    };
    const res = expandIntervalRow(row, "val", true);
    expect(res.length).toBe(2);
    expect(res[0]).toEqual({ zeitpunkt: "2026-06-02 00:00", datum: "2026-06-02", val: 60 });
    expect(res[1]).toEqual({ zeitpunkt: "2026-06-02 00:05", datum: "2026-06-02", val: 70 });
  });
});
