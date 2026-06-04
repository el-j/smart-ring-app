import type { DataRow } from "../../types/models";

export const expandSleepTotal = (rows: DataRow[]): DataRow[] => {
  return rows.map((row) => {
    const totalMin = Math.round(Number(row.total_sleep ?? 0) / 60);
    const deepMin = Math.round(Number(row.deep_sleep ?? 0) / 60);
    const lightMin = Math.round(Number(row.light_sleep ?? 0) / 60);
    const remMin = Math.round(Number(row.rapid_sleep ?? 0) / 60);
    const awakeMin = Math.round(Number(row.awake ?? 0) / 60);

    const startTs = Number(row.start_time ?? 0);
    const endTs = Number(row.end_time ?? 0);
    const startLabel = startTs > 0 ? new Date(startTs * 1000).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }) : "–";
    const endLabel = endTs > 0 ? new Date(endTs * 1000).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }) : "–";

    return {
      datum: String(row.date_str ?? ""),
      schlafzeit_gesamt_min: totalMin,
      tiefschlaf_min: deepMin,
      leichtschlaf_min: lightMin,
      rem_schlaf_min: remMin,
      wachphasen_min: awakeMin,
      einschlafzeit: startLabel,
      aufwachzeit: endLabel,
    };
  });
};
