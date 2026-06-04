import type { DataRow } from "../../types/models";
import { parseCSV } from "./parseCSV";
import { timeLabel } from "./timeLabel";

export interface IntervalRow {
  date_str: string;
  interval: string | number;
  index_str: string;
  value: string;
  [key: string]: string | number | null | undefined;
}

export const expandIntervalRow = (
  row: IntervalRow,
  valueLabel: string,
  isHrv = false
): DataRow[] => {
  const dateStr = String(row.date_str);
  const interval = Number(row.interval) || 5;
  const indices = parseCSV(row.index_str);
  const rawValues = parseCSV(row.value);

  const points: DataRow[] = [];

  if (isHrv) {
    // HRV stores pairs: value,0,value,0 – take every other value
    for (let i = 0; i < rawValues.length; i += 2) {
      const val = rawValues[i];
      if (val <= 0) continue;
      const slotIdx = Math.floor(i / 2);
      const minuteOfDay = slotIdx * interval;
      points.push({
        zeitpunkt: timeLabel(dateStr, minuteOfDay),
        datum: dateStr,
        [valueLabel]: val,
      });
    }
  } else {
    // Normal: one value per index slot
    // Use indices if they match values length, otherwise use sequential
    if (indices.length === rawValues.length) {
      indices.forEach((idx, i) => {
        const val = rawValues[i];
        if (val <= 0) return;
        const minuteOfDay = idx * interval;
        points.push({
          zeitpunkt: timeLabel(dateStr, minuteOfDay),
          datum: dateStr,
          [valueLabel]: val,
        });
      });
    } else {
      rawValues.forEach((val, i) => {
        if (val <= 0) return;
        const minuteOfDay = i * interval;
        points.push({
          zeitpunkt: timeLabel(dateStr, minuteOfDay),
          datum: dateStr,
          [valueLabel]: val,
        });
      });
    }
  }

  return points;
};
