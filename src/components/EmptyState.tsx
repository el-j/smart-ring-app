import { useTranslation } from "../hooks/useTranslation";

interface EmptyStateProps {
  onLoadDemo: () => void;
  onConnectBluetooth: () => void;
}

export const EmptyState = ({ onLoadDemo, onConnectBluetooth }: EmptyStateProps) => {
  const { t } = useTranslation();

  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/98 p-8 text-center transition duration-300">
      <div className="mb-6 flex h-20 w-20 animate-bounce items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-3xl text-white shadow-2xl shadow-blue-500/20">
        <i className="fa-solid fa-circle-nodes" />
      </div>
      <h2 className="text-xl font-bold tracking-tight text-white">{t("empty_state.title")}</h2>
      <p className="mt-2 max-w-md text-sm text-slate-400">
        {t("empty_state.desc")}
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={onLoadDemo} className="rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-blue-500/20 transition hover:bg-blue-500">
          {t("empty_state.start_demo")}
        </button>
        <button
          type="button"
          onClick={onConnectBluetooth}
          className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-5 py-2.5 text-xs font-semibold text-slate-300 transition hover:bg-slate-800"
        >
          <i className="fa-brands fa-bluetooth text-blue-400" /> {t("empty_state.connect_ring")}
        </button>
      </div>
    </div>
  );
};
