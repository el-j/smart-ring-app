import { useTranslation } from "../hooks/useTranslation";

interface ShizukuModalProps {
  open: boolean;
  onClose: () => void;
}

export const ShizukuModal = ({ open, onClose }: ShizukuModalProps) => {
  const { t } = useTranslation();

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-slate-800 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950/20 px-6 py-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400">
              <i className="fa-solid fa-circle-nodes" />
            </div>
            <h3 className="text-sm font-bold text-white">{t("shizuku_guide.title")}</h3>
          </div>
          <button type="button" onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-800 hover:text-white">
            <i className="fa-solid fa-xmark" />
          </button>
        </div>
        <div className="max-h-[70vh] space-y-5 overflow-y-auto p-6">
          <p className="text-xs text-slate-400">{t("shizuku_guide.desc")}</p>
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">{t("shizuku_guide.requirements")}</h4>
            <ul className="list-disc list-inside text-xs text-slate-400 space-y-1">
              <li>{t("shizuku_guide.req_root")}</li>
              <li>{t("shizuku_guide.req_termux")}</li>
              <li>{t("shizuku_guide.req_server")}</li>
            </ul>
          </div>
          <div className="space-y-3 pt-2">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">{t("shizuku_guide.setup_steps")}</h4>
            <div className="space-y-4">
              <div className="flex gap-3">
                <div className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-slate-800 text-[10px] font-bold text-slate-300">1</div>
                <p className="text-xs text-slate-400">{t("shizuku_guide.step1")}</p>
              </div>
              <div className="flex gap-3">
                <div className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-slate-800 text-[10px] font-bold text-slate-300">2</div>
                <div className="flex-1">
                  <p className="text-xs text-slate-400">{t("shizuku_guide.step2")}</p>
                  <code className="mt-2 block select-all rounded-lg border border-slate-800/80 bg-slate-950 p-2 font-mono text-[10px] text-emerald-400">
                    {t("shizuku_guide.command1")}
                  </code>
                </div>
              </div>
              <div className="flex gap-3">
                <div className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-slate-800 text-[10px] font-bold text-slate-300">3</div>
                <p className="text-xs text-slate-400">{t("shizuku_guide.step3")}</p>
              </div>
              <div className="flex gap-3">
                <div className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-slate-800 text-[10px] font-bold text-slate-300">4</div>
                <p className="text-xs text-slate-400">{t("shizuku_guide.step4")}</p>
              </div>
            </div>
          </div>
        </div>
        <div className="flex justify-end border-t border-slate-800 bg-slate-950/20 px-6 py-4">
          <button type="button" onClick={onClose} className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white shadow-lg shadow-blue-500/20 transition hover:bg-blue-500">
            {t("shizuku_guide.close")}
          </button>
        </div>
      </div>
    </div>
  );
};
