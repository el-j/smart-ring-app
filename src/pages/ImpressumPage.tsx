import { useTranslation } from "../hooks/useTranslation";

export const ImpressumPage = () => {
  const { t } = useTranslation();
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 p-6 text-slate-200">
      <h2 className="text-2xl font-bold text-white">{t("impressum.title")}</h2>
      <p className="text-sm text-slate-400">{t("impressum.desc")}</p>
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 text-sm text-slate-300">
        <p>{t("impressum.project")}</p>
        <p>{t("impressum.responsible")}</p>
        <p>{t("impressum.contact")}</p>
      </div>
      <p className="text-sm text-slate-400">
        Repository: <a href="https://github.com/el-j/smart-ring-app" target="_blank" rel="noreferrer" className="text-blue-400 hover:text-blue-300">https://github.com/el-j/smart-ring-app</a>
      </p>
    </main>
  );
};
