import { useTranslation } from "../hooks/useTranslation";

interface ProcessingOverlayProps {
  open: boolean;
  title: string;
  status: string;
  progress: number;
}

export const ProcessingOverlay = ({ open, title, status, progress }: ProcessingOverlayProps) => {
  const { t } = useTranslation();

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md space-y-6 rounded-3xl border border-slate-800 bg-slate-900 p-6 text-center shadow-2xl">
        <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
          <div className="absolute inset-0 animate-spin rounded-full border-4 border-slate-800 border-t-blue-500" />
          <i className="fa-solid fa-gears animate-pulse text-3xl text-blue-400" />
        </div>
        <div className="space-y-2">
          <h3 className="text-base font-bold text-white">{title}</h3>
          <p className="text-xs text-slate-400">{status}</p>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full border border-slate-800 bg-slate-950">
          <div className="h-full rounded-full bg-blue-600 transition-all duration-300" style={{ width: `${progress}%` }} />
        </div>
        <div className="flex justify-between font-mono text-[10px] text-slate-500">
          <span>{t("common.loading")}</span>
          <span>{progress}%</span>
        </div>
      </div>
    </div>
  );
};
