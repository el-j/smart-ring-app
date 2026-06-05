import { useTranslation } from "../hooks/useTranslation";

export const AboutPage = () => {
  const { t } = useTranslation();
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 p-6 text-slate-200">
      <h2 className="text-2xl font-bold text-white">{t("about.title")}</h2>
      <p className="text-sm text-slate-400">
        {t("about.desc")}
      </p>
      <p className="text-sm text-slate-400">
        Repository: <a href="https://github.com/el-j/smart-ring-app" target="_blank" rel="noreferrer" className="text-blue-400 hover:text-blue-300">https://github.com/el-j/smart-ring-app</a>
      </p>
    </main>
  );
};
