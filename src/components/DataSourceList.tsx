import { useTranslation } from "../hooks/useTranslation";
import type { DataSources } from "../types/models";

interface DataSourceListProps {
  sources: DataSources;
  selectedKey: string;
  onSelect: (key: string) => void;
}

const iconForKey = (key: string): string => {
  const lowKey = key.toLowerCase();
  if (["step", "schritt", "sport", "run", "walk"].some((s) => lowKey.includes(s))) return "fa-person-walking text-emerald-400";
  if (lowKey.includes("hrv")) return "fa-wave-square text-teal-400";
  if (["heart", "puls", "bpm", "herz"].some((s) => lowKey.includes(s))) return "fa-heart-pulse text-rose-400";
  if (["sleep", "schlaf"].some((s) => lowKey.includes(s))) return "fa-bed text-indigo-400";
  if (["blood", "sauerstoff", "spo2"].some((s) => lowKey.includes(s))) return "fa-droplet text-red-400";
  if (["temp", "temperatur"].some((s) => lowKey.includes(s))) return "fa-thermometer text-amber-400";
  if (["stress", "mental"].some((s) => lowKey.includes(s))) return "fa-brain text-purple-400";
  if (["bluetooth", "live-daten"].some((s) => lowKey.includes(s))) return "fa-bluetooth text-blue-400";
  return "fa-table";
};

export const DataSourceList = ({ sources, selectedKey, onSelect }: DataSourceListProps) => {
  const { t, tSourceKey } = useTranslation();
  // Filter out _meta: keys — those are hidden metadata, not user-facing
  const keys = Object.keys(sources).filter((k) => !k.startsWith("_meta:"));

  return (
    <div className="flex min-h-[220px] flex-1 flex-col">
      <div className="mb-3 flex items-center justify-between">
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">{t("dashboard.health_data")}</label>
        <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-400">{keys.length}</span>
      </div>

      <div className="max-h-[280px] flex-1 space-y-1.5 overflow-y-auto pr-1 lg:max-h-none">
        {keys.length === 0 && (
          <div className="rounded-xl border border-slate-900 bg-slate-900/20 py-8 text-center text-slate-500">
            <i className="fa-solid fa-database mb-2 block text-xl opacity-35" />
            <span className="text-xs">{t("dashboard.waiting_sources")}</span>
          </div>
        )}
        {keys.map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => onSelect(key)}
            className={`group flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition duration-150 ${
              selectedKey === key
                ? "border-blue-500 bg-blue-600 text-white"
                : "border-transparent text-slate-300 hover:border-slate-700/50 hover:bg-slate-800"
            }`}
          >
            <span className="flex items-center gap-2.5 truncate">
              <i className={`fa-solid w-4 text-center ${iconForKey(key)}`} />
              <span className="truncate" title={tSourceKey(key)}>
                {tSourceKey(key)}
              </span>
            </span>
            <i className="fa-solid fa-chevron-right text-[9px] text-slate-500 opacity-0 transition group-hover:opacity-100" />
          </button>
        ))}
      </div>
    </div>
  );
};
