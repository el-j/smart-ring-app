import type { DataRow } from "../../types/models";

export const expandStepTotal = (rows: DataRow[]): DataRow[] => {
  return rows.map((row) => ({
    datum: String(row.date_str ?? ""),
    schritte_gesamt: Number(row.step ?? 0),
    distanz_m: Number(row.distance ?? 0),
    kalorien: Math.round(Number(row.calorie ?? 0) / 1000),
  }));
};
