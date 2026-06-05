import { useTranslation } from "../hooks/useTranslation";
import type { DataRow } from "../types/models";

interface DataTableProps {
  columns: string[];
  rows: DataRow[];
  search: string;
  onSearchChange: (value: string) => void;
}

export const DataTable = ({ columns, rows, search, onSearchChange }: DataTableProps) => {
  const { t, tColumn, tSleepPhase, tSportType, tGender } = useTranslation();
  const displayRows = rows.slice(0, 500);

  const renderCell = (column: string, value: unknown) => {
    if (value === null || value === undefined) return "NULL";
    const str = (typeof value === "string" || typeof value === "number" || typeof value === "boolean")
      ? String(value)
      : JSON.stringify(value);
    const lowCol = column.toLowerCase();
    if (lowCol === "schlafphase" || lowCol === "phase_typ") {
      return tSleepPhase(str);
    }
    if (lowCol === "sportart" || lowCol === "activity") {
      return tSportType(str);
    }
    if (lowCol === "gender" || lowCol === "geschlecht") {
      return tGender(str);
    }
    return str;
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-800/80 bg-slate-900/80 shadow-xl">
      <div className="flex items-center justify-between border-b border-slate-800/80 bg-slate-900/50 px-6 py-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">{t("dashboard.table_title")}</h3>
        <div className="relative w-48 lg:w-64">
          <i className="fa-solid fa-magnifying-glass pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[10px] text-slate-500" />
          <input
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder={t("dashboard.search_placeholder")}
            className="w-full rounded-lg border border-slate-800 bg-slate-950 py-2 pl-8 pr-3 text-xs text-slate-200 outline-none focus:border-blue-500"
          />
        </div>
      </div>
      <div className="flex-1 overflow-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr>
              {columns.map((column) => (
                <th
                  key={column}
                  className="sticky top-0 border-b border-slate-800 bg-slate-900/60 px-4 py-3.5 text-[10px] font-bold tracking-wider text-slate-400"
                >
                  {tColumn(column).toUpperCase()}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {displayRows.length === 0 && (
              <tr>
                <td className="p-8 text-center italic text-slate-500" colSpan={Math.max(columns.length, 1)}>
                  {t("dashboard.no_matching_data")}
                </td>
              </tr>
            )}
            {displayRows.map((row, index) => (
              <tr key={`row-${index}`} className="border-b border-slate-800/40 transition duration-75 hover:bg-slate-900/40">
                {columns.map((column) => (
                  <td key={`${column}-${index}`} className="max-w-[180px] truncate px-4 py-3 font-mono text-[11px] text-slate-300">
                    {renderCell(column, row[column])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
