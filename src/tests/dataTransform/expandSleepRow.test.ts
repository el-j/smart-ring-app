import { describe, it, expect } from "vitest";
import { expandSleepRow } from "../../utils/dataTransform/expandSleepRow";

describe("expandSleepRow", () => {
  it("should expand valid sleep phase JSON string correctly", () => {
    const row = {
      date_str: "2026-06-02",
      detail: '[{"d":30,"t":1},{"d":60,"t":2}]',
      st: 1780441200, // 2026-06-02 05:00 UTC (depending on local timezone)
    };
    const res = expandSleepRow(row);
    expect(res.length).toBe(2);
    expect(res[0].schlafphase).toBe("Wachphase");
    expect(res[0].dauer_minuten).toBe(30);
    expect(res[1].schlafphase).toBe("Leichtschlaf");
    expect(res[1].dauer_minuten).toBe(60);
  });

  it("should return empty array for non-array details or parsing errors", () => {
    expect(expandSleepRow({ detail: "corrupt" })).toEqual([]);
    expect(expandSleepRow({ detail: "{}" })).toEqual([]);
    expect(expandSleepRow({ detail: "[]" })).toEqual([]);
  });
});
