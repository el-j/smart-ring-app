import type { DataRow } from "../../types/models";

/** Filter rows to a specific date. */
export const filterRowsByDate = (rows: DataRow[], date: string): DataRow[] => {
  return rows.filter((row) => {
    const d = row.datum ?? row.date_str ?? row.zeitpunkt;
    return typeof d === "string" && d.startsWith(date);
  });
};
