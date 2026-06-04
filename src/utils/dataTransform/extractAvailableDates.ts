import type { DataSources, DataSource } from "../../types/models";

/** Extract all unique dates from all data sources. */
export const extractAvailableDates = (sources: DataSources): string[] => {
  const dateSet = new Set<string>();

  Object.values(sources).forEach((source: DataSource) => {
    source.rows.forEach((row) => {
      const d = row.datum ?? row.date_str ?? row.zeitpunkt;
      if (typeof d === "string" && d.length >= 10) {
        dateSet.add(d.substring(0, 10));
      }
    });
  });

  return Array.from(dateSet).sort();
};
