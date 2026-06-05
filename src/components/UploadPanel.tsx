import { useTranslation } from "../hooks/useTranslation";

interface UploadPanelProps {
  onLoadDemo: () => void;
  onFileSelect: (file: File) => void;
  dimmed?: boolean;
}

export const UploadPanel = ({ onLoadDemo, onFileSelect, dimmed }: UploadPanelProps) => {
  const { t } = useTranslation();

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">{t("upload.title")}</label>
        <button type="button" onClick={onLoadDemo} className="flex items-center gap-1 text-xs font-medium text-blue-400 transition hover:text-blue-300">
          <i className="fa-solid fa-wand-magic-sparkles" /> {t("upload.demo")}
        </button>
      </div>

      <label className={`relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-800 bg-slate-900 p-6 text-center transition hover:border-blue-500/50 ${dimmed ? "opacity-50" : ""}`}>
        <input
          type="file"
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          accept=".db,.sqlite,.bak,.ab,.zip,.json"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) onFileSelect(file);
          }}
        />
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-blue-500/10">
          <i className="fa-solid fa-bolt-lightning text-lg text-blue-400" />
        </div>
        <h4 className="text-xs font-semibold text-white">{t("upload.title")}</h4>
        <p className="mt-1 max-w-[260px] text-[10px] text-slate-400">{t("upload.subtitle")}</p>
      </label>
    </div>
  );
};
