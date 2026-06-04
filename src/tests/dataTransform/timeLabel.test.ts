import { describe, it, expect } from "vitest";
import { timeLabel } from "../../utils/dataTransform/timeLabel";

describe("timeLabel", () => {
  it("should format minutes correctly into HH:MM", () => {
    expect(timeLabel("2026-06-02", 0)).toBe("2026-06-02 00:00");
    expect(timeLabel("2026-06-02", 90)).toBe("2026-06-02 01:30");
    expect(timeLabel("2026-06-02", 1439)).toBe("2026-06-02 23:59");
  });

  it("should wrap hours exceeding 24 hours", () => {
    expect(timeLabel("2026-06-02", 1440)).toBe("2026-06-02 00:00");
  });
});
