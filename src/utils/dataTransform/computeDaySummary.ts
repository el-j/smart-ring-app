import type { DataSources } from "../../types/models";
import { filterRowsByDate } from "./filterRowsByDate";

export interface DaySummary {
  date: string;
  avgHeartRate: number | null;
  totalSteps: number | null;
  totalDistance: number | null;
  sleepMinutes: number | null;
  avgSpo2: number | null;
  avgStress: number | null;
  avgHrv: number | null;
  avgTemp: number | null;
}

/** Compute summary statistics for a given date across all sources. */
export const computeDaySummary = (sources: DataSources, date: string): DaySummary => {
  const summary: DaySummary = {
    date,
    avgHeartRate: null,
    totalSteps: null,
    totalDistance: null,
    sleepMinutes: null,
    avgSpo2: null,
    avgStress: null,
    avgHrv: null,
    avgTemp: null,
  };

  Object.entries(sources).forEach(([key, source]) => {
    const dayRows = filterRowsByDate(source.rows, date);
    if (dayRows.length === 0) return;

    // Skip _meta: sources for summary computation
    if (key.startsWith("_meta:")) return;

    if (key.includes("Herzfrequenz")) {
      const values = dayRows.map((r) => Number(r.herzfrequenz_bpm)).filter((v) => v > 0);
      if (values.length > 0) {
        summary.avgHeartRate = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
      }
    }

    if (key.includes("Schritte")) {
      // Use schritte_gesamt from total rows, or sum detail schritte
      const totalRow = dayRows.find((r) => r.schritte_gesamt !== undefined);
      if (totalRow) {
        summary.totalSteps = Number(totalRow.schritte_gesamt ?? 0);
        summary.totalDistance = Number(totalRow.distanz_m ?? 0);
      } else {
        const stepValues = dayRows.map((r) => Number(r.schritte ?? 0)).filter((v) => v > 0);
        if (stepValues.length > 0) {
          summary.totalSteps = stepValues.reduce((a, b) => a + b, 0);
        }
      }
    }

    if (key.includes("Schlaf")) {
      const totalRow = dayRows.find((r) => r.schlafzeit_gesamt_min !== undefined);
      if (totalRow) {
        summary.sleepMinutes = Number(totalRow.schlafzeit_gesamt_min ?? 0);
      }
    }

    if (key.includes("SpO2")) {
      const values = dayRows.map((r) => Number(r.spo2_prozent)).filter((v) => v > 0);
      if (values.length > 0) {
        summary.avgSpo2 = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
      }
    }

    if (key.includes("Stress")) {
      const values = dayRows.map((r) => Number(r.stress_level)).filter((v) => v > 0);
      if (values.length > 0) {
        summary.avgStress = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
      }
    }

    if (key.includes("HRV")) {
      const values = dayRows.map((r) => Number(r.hrv_ms)).filter((v) => v > 0);
      if (values.length > 0) {
        summary.avgHrv = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
      }
    }

    if (key.includes("Körpertemperatur")) {
      const values = dayRows.map((r) => Number(r.temperatur_celsius)).filter((v) => v > 0);
      if (values.length > 0) {
        summary.avgTemp = Number((values.reduce((a, b) => a + b, 0) / values.length).toFixed(1));
      }
    }
  });

  return summary;
};
