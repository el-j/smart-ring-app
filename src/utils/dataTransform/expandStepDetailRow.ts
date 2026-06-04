import type { DataRow } from "../../types/models";
import { parseCSV } from "./parseCSV";
import { timeLabel } from "./timeLabel";

export const expandStepDetailRow = (row: DataRow): DataRow[] => {
  const dateStr = String(row.date_str ?? "");
  const interval = Number(row.interval ?? 900);
  const intervalMin = Math.round(interval / 60);
  const indices = parseCSV(String(row.index_str ?? ""));
  const counts = parseCSV(String(row.counts ?? ""));
  const miles = parseCSV(String(row.miles ?? ""));
  const calories = parseCSV(String(row.calories ?? ""));

  const points: DataRow[] = [];

  indices.forEach((idx, i) => {
    const stepCount = counts[i] ?? 0;
    if (stepCount <= 0) return;
    const minuteOfDay = idx * intervalMin;

    points.push({
      zeitpunkt: timeLabel(dateStr, minuteOfDay),
      datum: dateStr,
      schritte: stepCount,
      distanz_m: miles[i] ?? 0,
      kalorien: Math.round((calories[i] ?? 0) / 1000),
    });
  });

  return points;
};
