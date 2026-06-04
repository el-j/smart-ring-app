import type { DataRow } from "../../types/models";
import { parseJsonArray } from "./parseJsonArray";
import { timeLabel } from "./timeLabel";

export const expandBloodOxygenRow = (row: DataRow): DataRow[] => {
  const dateStr = String(row.date_str ?? "");
  const minArr = parseJsonArray(String(row.min_array ?? ""));
  const maxArr = parseJsonArray(String(row.max_array ?? ""));

  const points: DataRow[] = [];
  const len = Math.max(minArr.length, maxArr.length);

  for (let h = 0; h < len; h++) {
    const minVal = minArr[h] ?? 0;
    const maxVal = maxArr[h] ?? 0;
    const avg = minVal > 0 && maxVal > 0 ? Math.round((minVal + maxVal) / 2) : minVal || maxVal;
    if (avg <= 0) continue;
    points.push({
      zeitpunkt: timeLabel(dateStr, h * 60),
      datum: dateStr,
      spo2_prozent: avg,
      spo2_min: minVal,
      spo2_max: maxVal,
    });
  }

  return points;
};
