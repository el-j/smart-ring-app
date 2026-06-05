import { useTranslation } from "../hooks/useTranslation";

interface LiveBackendPanelProps {
  shizukuActive: boolean;
  rootActive: boolean;
  syncing: boolean;
  onSync: () => void;
}

export const LiveBackendPanel = ({
  shizukuActive,
  rootActive,
  syncing,
  onSync
}: LiveBackendPanelProps) => {
  const { t } = useTranslation();

  return (
    <div className="group relative overflow-hidden rounded-2xl border border-slate-800/80 bg-slate-900 p-5 shadow-xl">
      <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-emerald-500/5 blur-xl transition group-hover:bg-emerald-500/10" />
      <div className="mb-4 flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
          <i className="fa-solid fa-arrows-rotate text-sm text-emerald-400" />
          {t("backend.title")}
        </h3>
        <span className="h-2 w-2 rounded-full bg-emerald-500" />
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg border border-slate-850 bg-slate-950/60 p-2.5">
            <span className="text-[9px] text-slate-500 block font-semibold uppercase">Shizuku</span>
            <span
              className={`text-xs font-bold mt-1 inline-block ${
                shizukuActive ? "text-emerald-400" : "text-amber-400"
              }`}
            >
              {shizukuActive ? `${t("backend.active")} (Bypass)` : t("backend.inactive")}
            </span>
          </div>
          <div className="rounded-lg border border-slate-850 bg-slate-950/60 p-2.5">
            <span className="text-[9px] text-slate-500 block font-semibold uppercase">Root-Rechte</span>
            <span
              className={`text-xs font-bold mt-1 inline-block ${
                rootActive ? "text-emerald-400" : "text-rose-400"
              }`}
            >
              {rootActive ? t("backend.active") : t("backend.missing")}
            </span>
          </div>
        </div>

        <button
          type="button"
          disabled={syncing}
          onClick={onSync}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-semibold py-2.5 px-4 text-xs transition shadow-lg shadow-emerald-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {syncing ? (
            <>
              <i className="fa-solid fa-spinner animate-spin" /> {t("backend.reading")}
            </>
          ) : (
            <>
              <i className="fa-solid fa-arrows-rotate" /> {t("backend.sync_now")}
            </>
          )}
        </button>
      </div>
    </div>
  );
};
