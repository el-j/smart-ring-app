import { useTranslation } from "../hooks/useTranslation";

interface BluetoothPanelProps {
  unsupported: boolean;
  connected: boolean;
  deviceName: string;
  battery: string;
  pulse: string;
  logs: string[];
  onConnect: () => void;
  onDisconnect: () => void;
  onMeasure: () => void;
}

export const BluetoothPanel = ({
  unsupported,
  connected,
  deviceName,
  battery,
  pulse,
  logs,
  onConnect,
  onDisconnect,
  onMeasure
}: BluetoothPanelProps) => {
  const { t } = useTranslation();

  return (
    <div className="group relative overflow-hidden rounded-2xl border border-slate-800/80 bg-slate-900 p-5 shadow-xl">
      <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-blue-500/5 blur-xl transition group-hover:bg-blue-500/10" />
      <div className="mb-4 flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
          <i className="fa-brands fa-bluetooth text-sm text-blue-400" />
          {t("bluetooth.title")}
        </h3>
        <span className={`h-2 w-2 rounded-full ${connected ? "bg-emerald-500" : "bg-rose-500"}`} />
      </div>

      <div className="space-y-4">
        {unsupported && (
          <div className="flex gap-2 rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-xs text-rose-300">
            <i className="fa-solid fa-triangle-exclamation flex-shrink-0 text-base" />
            <p>{t("bluetooth.unsupported")}</p>
          </div>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onConnect}
            className={`flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-blue-500/20 transition hover:from-blue-500 hover:to-indigo-500 ${
              connected ? "hidden" : "flex"
            }`}
          >
            <i className="fa-solid fa-link" /> {t("bluetooth.connect")}
          </button>
          <button
            type="button"
            onClick={onDisconnect}
            className={`${connected ? "flex" : "hidden"} items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-xs font-semibold text-slate-300 transition hover:bg-slate-700`}
          >
            <i className="fa-solid fa-power-off" /> {t("bluetooth.disconnect")}
          </button>
        </div>

        <div className={`${connected ? "block" : "hidden"} space-y-3 rounded-xl border border-slate-800/60 bg-slate-950/60 p-4`}>
          <div className="flex items-center justify-between border-b border-slate-800/50 pb-2">
            <span className="text-[10px] font-semibold text-slate-500">{t("bluetooth.status_live")}</span>
            <span className="text-[10px] font-semibold text-emerald-400">{t("bluetooth.status_connected")}</span>
          </div>
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="rounded-lg border border-slate-800 bg-slate-900 p-2 text-[10px]">
              <p className="text-slate-500">{t("bluetooth.device")}</p>
              <p className="mt-1 truncate font-semibold text-white">{deviceName}</p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900 p-2 text-[10px]">
              <p className="text-slate-500">{t("bluetooth.battery")}</p>
              <p className="mt-1 font-semibold text-emerald-400">{battery}</p>
            </div>
            <div className="col-span-2 rounded-lg border border-slate-800 bg-slate-900 p-2 text-[10px]">
              <p className="text-slate-500">{t("bluetooth.pulse")}</p>
              <p className="mt-1 text-lg font-bold text-rose-400">{pulse}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onMeasure}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-emerald-500/20 bg-emerald-600/10 px-3 py-1.5 text-[10px] font-medium text-emerald-400 transition hover:bg-emerald-600/20"
          >
            <i className="fa-solid fa-play" /> {t("bluetooth.start_measure")}
          </button>
        </div>

        <div className="flex h-24 flex-col gap-1 overflow-y-auto rounded-xl border border-slate-800/60 bg-slate-950 p-3 font-mono text-[9px] text-slate-400">
          {logs.map((log, index) => (
            <div key={`${log}-${index}`}>{log}</div>
          ))}
        </div>
      </div>
    </div>
  );
};
