import { describe, it, expect } from "vitest";
import { computeDaySummary } from "../../utils/dataTransform/computeDaySummary";
import type { DataSources } from "../../types/models";

describe("computeDaySummary", () => {
  it("should compute day summary aggregates correctly", () => {
    const sources: DataSources = {
      "❤️ Herzfrequenz": {
        type: "json",
        columns: ["zeitpunkt", "datum", "herzfrequenz_bpm"],
        rows: [
          { datum: "2026-06-02", herzfrequenz_bpm: 60 },
          { datum: "2026-06-02", herzfrequenz_bpm: 80 },
          { datum: "2026-06-03", herzfrequenz_bpm: 90 }, // other day
        ],
        fileName: "test.db",
      },
      "🚶 Schritte": {
        type: "json",
        columns: ["datum", "schritte_gesamt", "distanz_m"],
        rows: [
          { datum: "2026-06-02", schritte_gesamt: 5000, distanz_m: 3500 },
        ],
        fileName: "test.db",
      },
      "😴 Schlaf": {
        type: "json",
        columns: ["datum", "schlafzeit_gesamt_min"],
        rows: [
          { datum: "2026-06-02", schlafzeit_gesamt_min: 420 },
        ],
        fileName: "test.db",
      },
      "🫁 Blutsauerstoff (SpO2)": {
        type: "json",
        columns: ["datum", "spo2_prozent"],
        rows: [
          { datum: "2026-06-02", spo2_prozent: 98 },
          { datum: "2026-06-02", spo2_prozent: 96 },
        ],
        fileName: "test.db",
      },
      "😰 Stresslevel": {
        type: "json",
        columns: ["datum", "stress_level"],
        rows: [
          { datum: "2026-06-02", stress_level: 30 },
          { datum: "2026-06-02", stress_level: 40 },
        ],
        fileName: "test.db",
      },
      "💚 HRV": {
        type: "json",
        columns: ["datum", "hrv_ms"],
        rows: [
          { datum: "2026-06-02", hrv_ms: 50 },
          { datum: "2026-06-02", hrv_ms: 60 },
        ],
        fileName: "test.db",
      },
      "🌡️ Körpertemperatur": {
        type: "json",
        columns: ["datum", "temperatur_celsius"],
        rows: [
          { datum: "2026-06-02", temperatur_celsius: 36.4 },
          { datum: "2026-06-02", temperatur_celsius: 36.6 },
        ],
        fileName: "test.db",
      },
      "_meta:tagesziele": {
        type: "json",
        columns: ["datum", "schritte_ziel"],
        rows: [{ datum: "2026-06-02", schritte_ziel: 10000 }],
        fileName: "test.db",
      },
      "DB: empty_source": {
        type: "json",
        columns: ["datum"],
        rows: [{ datum: "2026-06-03" }],
        fileName: "test.db",
      },
    };

    const summary = computeDaySummary(sources, "2026-06-02");
    expect(summary).toEqual({
      date: "2026-06-02",
      avgHeartRate: 70, // (60+80)/2
      totalSteps: 5000,
      totalDistance: 3500,
      sleepMinutes: 420,
      avgSpo2: 97, // (98+96)/2
      avgStress: 35, // (30+40)/2
      avgHrv: 55, // (50+60)/2
      avgTemp: 36.5, // (36.4+36.6)/2
    });
  });

  it("should compute steps sum from details if total row is missing", () => {
    const sources: DataSources = {
      "🚶 Schritte": {
        type: "json",
        columns: ["datum", "schritte"],
        rows: [
          { datum: "2026-06-02", schritte: 1000 },
          { datum: "2026-06-02", schritte: 2500 },
          { datum: "2026-06-02", schritte: null as any }, // triggers fallback
        ],
        fileName: "test.db",
      },
    };

    const summary = computeDaySummary(sources, "2026-06-02");
    expect(summary.totalSteps).toBe(3500);
    expect(summary.totalDistance).toBeNull();
  });

  it("should fallback to 0 for steps and sleep totals if fields are missing", () => {
    const sources: DataSources = {
      "🚶 Schritte": {
        type: "json",
        columns: ["datum", "schritte_gesamt", "distanz_m"],
        rows: [
          { datum: "2026-06-02", schritte_gesamt: null as any, distanz_m: null as any },
        ],
        fileName: "test.db",
      },
      "😴 Schlaf": {
        type: "json",
        columns: ["datum", "schlafzeit_gesamt_min"],
        rows: [
          { datum: "2026-06-02", schlafzeit_gesamt_min: null as any },
        ],
        fileName: "test.db",
      },
    };

    const summary = computeDaySummary(sources, "2026-06-02");
    expect(summary.totalSteps).toBe(0);
    expect(summary.totalDistance).toBe(0);
    expect(summary.sleepMinutes).toBe(0);
  });

  it("should handle empty or invalid rows gracefully for all metrics", () => {
    const sources: DataSources = {
      "❤️ Herzfrequenz": {
        type: "json",
        columns: ["datum", "herzfrequenz_bpm"],
        rows: [
          { datum: "2026-06-02", herzfrequenz_bpm: 0 },
          { datum: "2026-06-02", herzfrequenz_bpm: null as any },
        ],
        fileName: "test.db",
      },
      "🚶 Schritte": {
        type: "json",
        columns: ["datum", "schritte"],
        rows: [
          { datum: "2026-06-02", schritte: 0 },
        ],
        fileName: "test.db",
      },
      "😴 Schlaf": {
        type: "json",
        columns: ["datum", "schlafphase"],
        rows: [
          { datum: "2026-06-02", schlafphase: "Leichtschlaf" }, // no total sleep minutes row
        ],
        fileName: "test.db",
      },
      "🫁 Blutsauerstoff (SpO2)": {
        type: "json",
        columns: ["datum", "spo2_prozent"],
        rows: [
          { datum: "2026-06-02", spo2_prozent: 0 },
        ],
        fileName: "test.db",
      },
      "😰 Stresslevel": {
        type: "json",
        columns: ["datum", "stress_level"],
        rows: [
          { datum: "2026-06-02", stress_level: 0 },
        ],
        fileName: "test.db",
      },
      "💚 HRV": {
        type: "json",
        columns: ["datum", "hrv_ms"],
        rows: [
          { datum: "2026-06-02", hrv_ms: 0 },
        ],
        fileName: "test.db",
      },
      "🌡️ Körpertemperatur": {
        type: "json",
        columns: ["datum", "temperatur_celsius"],
        rows: [
          { datum: "2026-06-02", temperatur_celsius: 0 },
        ],
        fileName: "test.db",
      },
    };

    const summary = computeDaySummary(sources, "2026-06-02");
    expect(summary).toEqual({
      date: "2026-06-02",
      avgHeartRate: null,
      totalSteps: null,
      totalDistance: null,
      sleepMinutes: null,
      avgSpo2: null,
      avgStress: null,
      avgHrv: null,
      avgTemp: null,
    });
  });
});
