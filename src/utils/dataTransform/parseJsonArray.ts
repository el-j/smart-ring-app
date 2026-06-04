import { parseCSV } from "./parseCSV";

/** Parse a JSON array string like "[97,98,96]" into number[]. */
export const parseJsonArray = (val: string | null | undefined): number[] => {
  if (!val || typeof val !== "string") return [];
  try {
    const parsed = JSON.parse(val) as unknown;
    if (Array.isArray(parsed)) return parsed.map(Number).filter((n) => !Number.isNaN(n));
  } catch {
    /* fall through */
  }
  return parseCSV(val.replace(/[[\]]/g, ""));
};
