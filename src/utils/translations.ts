export const translateColumnName = (name: string): string => {
  const low = name.toLowerCase();
  if (low === "a") return "Zeitpunkt";
  if (low === "b") return "Messwert";
  if (low === "c") return "Status_Code";
  if (low === "d") return "Zusatz_Info";
  return name;
};

export const translateColumns = (columns: string[], enabled: boolean): string[] => {
  if (!enabled) return columns;
  return columns.map(translateColumnName);
};
