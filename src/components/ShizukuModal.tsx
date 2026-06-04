interface ShizukuModalProps {
  open: boolean;
  onClose: () => void;
}

export const ShizukuModal = ({ open, onClose }: ShizukuModalProps) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-slate-800 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950/20 px-6 py-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400">
              <i className="fa-solid fa-circle-nodes" />
            </div>
            <h3 className="text-sm font-bold text-white">Shizuku & Root Verbindungsguide</h3>
          </div>
          <button type="button" onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-800 hover:text-white">
            <i className="fa-solid fa-xmark" />
          </button>
        </div>
        <div className="max-h-[70vh] space-y-5 overflow-y-auto p-6">
          <div className="flex gap-4">
            <div className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-slate-800 text-xs font-bold text-slate-300">1</div>
            <div>
              <h4 className="text-xs font-semibold text-white">Shizuku Manager installieren</h4>
              <p className="mt-1 text-xs text-slate-400">Installiere Shizuku aus dem Play Store und starte den Dienst einmalig per ADB.</p>
            </div>
          </div>
          <div className="flex gap-4">
            <div className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-slate-800 text-xs font-bold text-slate-300">2</div>
            <div>
              <h4 className="text-xs font-semibold text-white">Termux-Integration aktivieren</h4>
              <p className="mt-1 text-xs text-slate-400">Aktiviere Root/ADB Zugriff in Termux und pruefe Dateirechte fuer Backup-Pfade.</p>
              <code className="mt-2 block select-all rounded-lg border border-slate-800/80 bg-slate-950 p-2.5 font-mono text-[11px] text-emerald-400">
                su -c 'ls /data/data/com.ring.blaupunkt/'
              </code>
            </div>
          </div>
          <div className="flex gap-4">
            <div className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-slate-800 text-xs font-bold text-slate-300">3</div>
            <div>
              <h4 className="text-xs font-semibold text-white">Datenbank vollautomatisch abgreifen</h4>
              <p className="mt-1 text-xs text-slate-400">Starte den Sync-Button im Dashboard, um aktuelle Ring-Daten lokal zu extrahieren.</p>
            </div>
          </div>
        </div>
        <div className="flex justify-end border-t border-slate-800 bg-slate-950/20 px-6 py-4">
          <button type="button" onClick={onClose} className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white shadow-lg shadow-blue-500/20 transition hover:bg-blue-500">
            Alles klar!
          </button>
        </div>
      </div>
    </div>
  );
};
