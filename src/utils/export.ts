import type { DataRow } from "../types/models";

const escapeCsvCell = (value: string): string => {
  const escaped = value.replace(/"/g, '""');
  return /[",\n]/.test(escaped) ? `"${escaped}"` : escaped;
};

export const toCsv = (columns: string[], rows: DataRow[]): string => {
  const header = columns.join(",");
  const body = rows.map((row) => columns.map((column) => escapeCsvCell(String(row[column] ?? ""))).join(","));
  return [header, ...body].join("\n");
};

export const triggerDownload = (content: string, fileType: string, fileName: string): void => {
  const blob = new Blob([content], { type: fileType });
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.href = url;
  link.download = fileName;
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
