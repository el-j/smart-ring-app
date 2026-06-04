import type { DataRow } from "../../types/models";
import { timeLabel } from "./timeLabel";

export const expandTemperatureRows = (rows: DataRow[]): DataRow[] => {
  return rows
    .filter((row) => {
      const temp = Number(row.temperature ?? 0);
      return temp > 0;
    })
    .map((row) => {
      const dateStr = String(row.date_str ?? "");
      const minute = Number(row.min ?? 0);
      const rawTemp = Number(row.temperature);
      // Blaupunkt stores temperature as raw value * 0.1 offset from 30°C
      // or sometimes as direct °C * 10. Values like 20 mean ~32.0°C
      const tempCelsius = rawTemp > 100 ? rawTemp / 10 : 30 + rawTemp * 0.1;

      return {
        zeitpunkt: timeLabel(dateStr, minute),
        datum: dateStr,
        temperatur_celsius: Number(tempCelsius.toFixed(1)),
      };
    });
};
