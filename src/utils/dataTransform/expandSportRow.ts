import type { DataRow } from "../../types/models";
import { parseCSV } from "./parseCSV";

export const expandSportRow = (row: DataRow): DataRow[] => {
  const dateStr = String(row.date_str ?? "");
  const rateValues = parseCSV(String(row.rate_value ?? ""));
  const startTs = Number(row.start_time ?? 0);
  const sportType = Number(row.sport_type ?? 0);
  const sportNames: Record<number, string> = {
    1: "Laufen",
    2: "Gehen",
    3: "Radfahren",
    4: "Training",
    5: "Schwimmen",
  };

  if (rateValues.length === 0) {
    return [{
      datum: dateStr,
      sportart: sportNames[sportType] ?? `Sport ${sportType}`,
      dauer_min: Number(row.duration ?? 0),
      distanz_m: Number(row.distance ?? 0),
      kalorien: Math.round(Number(row.calories ?? 0) / 1000),
      schritte: Number(row.steps ?? 0),
      avg_herzfrequenz: Number(row.avg_rate ?? 0),
    }];
  }

  return rateValues.map((hr, i) => {
    const ts = startTs + i * 60;
    const d = new Date(ts * 1000);
    const label = `${dateStr} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
    return {
      zeitpunkt: label,
      datum: dateStr,
      herzfrequenz_bpm: hr,
      sportart: sportNames[sportType] ?? `Sport ${sportType}`,
    };
  });
};
