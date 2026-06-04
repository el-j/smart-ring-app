/** Parse a comma-separated numeric string into an array of numbers. */
export const parseCSV = (csv: string | null | undefined): number[] => {
  if (!csv || typeof csv !== "string") return [];
  return csv
    .split(",")
    .map((v) => Number(v.trim()))
    .filter((v) => !Number.isNaN(v));
};
