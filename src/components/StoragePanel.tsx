import { useTranslation } from "../hooks/useTranslation";

interface StoragePanelProps {
  hasData: boolean;
  sourcesCount: number;
  onExport: () => void;
  onImport: (file: File) => void;
  onClear: () => void;
}

export const StoragePanel = ({
  hasData,
  sourcesCount,
  onExport,
  onImport,
  onClear
}: StoragePanelProps) => {
  const { t } = useTranslation();

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
          {t("storage.title")}
        </label>
        {hasData && (
          <button
            type="button"
            onClick={onClear}
            className="flex items-center gap-1 text-[10px] font-medium text-red-400 transition hover:text-red-300"
          >
            <i className="fa-solid fa-trash-can" /> {t("storage.clear")}
          </button>
        )}
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-4">
        {/* Status indicator */}
        <div className="flex items-start gap-3">
          <div className={`mt-0.5 flex h-7 w-7 items-center justify-center rounded-full ${
            hasData ? "bg-indigo-500/10 text-indigo-400" : "bg-slate-800 text-slate-500"
          }`}>
            <i className="fa-solid fa-database text-xs" />
          </div>
          <div>
            <h5 className="text-xs font-semibold text-white">{t("storage.status")}</h5>
            <p className="mt-0.5 text-[10px] text-slate-400">
              {hasData 
                ? t("storage.desc", { count: sourcesCount })
                : t("storage.empty")}
            </p>
          </div>
        </div>

        {/* Buttons */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          {/* Export Button */}
          <button
            type="button"
            disabled={!hasData}
            onClick={onExport}
            className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold shadow-md transition ${
              hasData
                ? "bg-indigo-600 text-white hover:bg-indigo-500 shadow-indigo-500/5 hover:shadow-indigo-500/10"
                : "bg-slate-800 text-slate-500 cursor-not-allowed"
            }`}
          >
            <i className="fa-solid fa-download" /> {t("storage.export").replace(" (.sra)", "")}
          </button>

          {/* Import Button */}
          <label className="relative flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 cursor-pointer hover:bg-slate-700 transition">
            <input
              type="file"
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              accept=".sra"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) {
                  onImport(file);
                  // Reset file value to allow importing the same file again
                  event.target.value = "";
                }
              }}
            />
            <i className="fa-solid fa-upload" /> {t("storage.import").replace(" (.sra)", "")}
          </label>
        </div>
      </div>
    </div>
  );
};
