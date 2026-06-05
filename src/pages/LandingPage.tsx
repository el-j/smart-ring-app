import { Link } from "react-router-dom";
import { useState } from "react";
import { useTranslation } from "../hooks/useTranslation";

export const LandingPage = () => {
  const [activeTab, setActiveTab] = useState<"blaupunkt" | "xiaomi">("blaupunkt");
  const { t } = useTranslation();

  return (
    <main className="flex-1 overflow-y-auto bg-slate-950 text-slate-100">
      {/* Hero Section */}
      <section className="relative overflow-hidden px-6 py-20 text-center lg:px-8 lg:py-28">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-indigo-900/40 via-slate-950 to-slate-950 -z-10" />
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[500px] h-[500px] bg-indigo-600/10 rounded-full blur-[120px] -z-10" />
        
        <div className="mx-auto max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-4 py-1.5 text-xs font-semibold text-indigo-400 backdrop-blur-md mb-6">
            {t("landing.tagline")}
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-6xl bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
            {t("landing.title")}
          </h1>
          <p className="mt-6 text-lg leading-8 text-slate-400 max-w-2xl mx-auto">
            {t("landing.subtitle")}
          </p>
          <div className="mt-10 flex items-center justify-center gap-x-6">
            <Link
              to="/app"
              className="rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/30 hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-600 transition-all duration-300 transform hover:-translate-y-0.5 hover:shadow-indigo-600/50"
            >
              {t("landing.start_app")}
            </Link>
            <a
              href="https://github.com/el-j/smart-ring-app"
              target="_blank"
              rel="noreferrer"
              className="text-sm font-semibold leading-6 text-slate-300 hover:text-white transition-colors duration-200"
            >
              {t("landing.github_code")} <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="mx-auto max-w-7xl px-6 lg:px-8 py-12">
        <h2 className="text-2xl font-bold text-center text-white mb-12 sm:text-3xl">
          {t("landing.features_title")}
        </h2>
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {/* Feature 1 */}
          <div className="relative rounded-2xl border border-slate-800 bg-slate-900/40 p-6 backdrop-blur-md hover:border-indigo-500/40 transition-all duration-300">
            <div className="text-3xl mb-4">⚡</div>
            <h3 className="text-lg font-semibold text-white">{t("landing.feature_worker.title")}</h3>
            <p className="mt-2 text-sm text-slate-400">
              {t("landing.feature_worker.desc")}
            </p>
          </div>

          {/* Feature 2 */}
          <div className="relative rounded-2xl border border-slate-800 bg-slate-900/40 p-6 backdrop-blur-md hover:border-indigo-500/40 transition-all duration-300">
            <div className="text-3xl mb-4">🔒</div>
            <h3 className="text-lg font-semibold text-white">{t("landing.feature_privacy.title")}</h3>
            <p className="mt-2 text-sm text-slate-400">
              {t("landing.feature_privacy.desc")}
            </p>
          </div>

          {/* Feature 3 */}
          <div className="relative rounded-2xl border border-slate-800 bg-slate-900/40 p-6 backdrop-blur-md hover:border-indigo-500/40 transition-all duration-300">
            <div className="text-3xl mb-4">📦</div>
            <h3 className="text-lg font-semibold text-white">{t("landing.feature_portability.title")}</h3>
            <p className="mt-2 text-sm text-slate-400">
              {t("landing.feature_portability.desc")}
            </p>
          </div>

          {/* Feature 4 */}
          <div className="relative rounded-2xl border border-slate-800 bg-slate-900/40 p-6 backdrop-blur-md hover:border-indigo-500/40 transition-all duration-300">
            <div className="text-3xl mb-4">📡</div>
            <h3 className="text-lg font-semibold text-white">{t("landing.feature_bluetooth.title")}</h3>
            <p className="mt-2 text-sm text-slate-400">
              {t("landing.feature_bluetooth.desc")}
            </p>
          </div>

          {/* Feature 5 */}
          <div className="relative rounded-2xl border border-slate-800 bg-slate-900/40 p-6 backdrop-blur-md hover:border-indigo-500/40 transition-all duration-300">
            <div className="text-3xl mb-4">🐚</div>
            <h3 className="text-lg font-semibold text-white">{t("landing.feature_backend.title")}</h3>
            <p className="mt-2 text-sm text-slate-400">
              {t("landing.feature_backend.desc")}
            </p>
          </div>

          {/* Feature 6 */}
          <div className="relative rounded-2xl border border-slate-800 bg-slate-900/40 p-6 backdrop-blur-md hover:border-indigo-500/40 transition-all duration-300">
            <div className="text-3xl mb-4">📊</div>
            <h3 className="text-lg font-semibold text-white">{t("landing.feature_charts.title")}</h3>
            <p className="mt-2 text-sm text-slate-400">
              {t("landing.feature_charts.desc")}
            </p>
          </div>
        </div>
      </section>

      {/* Guide Section */}
      <section className="mx-auto max-w-4xl px-6 lg:px-8 py-16">
        <div className="rounded-3xl border border-slate-800 bg-slate-900/20 p-8 backdrop-blur-sm">
          <h2 className="text-xl font-bold text-white mb-6">
            {t("landing.guide.title")}
          </h2>

          <div className="flex border-b border-slate-800 mb-6">
            <button
              onClick={() => setActiveTab("blaupunkt")}
              className={`pb-3 text-sm font-semibold border-b-2 transition-all ${
                activeTab === "blaupunkt"
                  ? "border-indigo-500 text-white"
                  : "border-transparent text-slate-400 hover:text-slate-200"
              } mr-6`}
            >
              {t("landing.guide.tab_blaupunkt")}
            </button>
            <button
              onClick={() => setActiveTab("xiaomi")}
              className={`pb-3 text-sm font-semibold border-b-2 transition-all ${
                activeTab === "xiaomi"
                  ? "border-indigo-500 text-white"
                  : "border-transparent text-slate-400 hover:text-slate-200"
              }`}
            >
              {t("landing.guide.tab_xiaomi")}
            </button>
          </div>

          {activeTab === "blaupunkt" ? (
            <div className="space-y-4 text-sm text-slate-300">
              <p>
                {t("landing.guide.blaupunkt_desc")}
              </p>
              <ol className="list-decimal list-inside space-y-2 text-slate-400">
                <li>{t("landing.guide.blaupunkt_step1")}</li>
                <li>{t("landing.guide.blaupunkt_step2")}</li>
                <li>{t("landing.guide.blaupunkt_step3")}</li>
                <li>{t("landing.guide.blaupunkt_step4")}</li>
                <li>{t("landing.guide.blaupunkt_step5")}</li>
              </ol>
            </div>
          ) : (
            <div className="space-y-4 text-sm text-slate-300">
              <p>
                {t("landing.guide.xiaomi_desc")}
              </p>
              <ol className="list-decimal list-inside space-y-2 text-slate-400">
                <li>{t("landing.guide.xiaomi_step1")}</li>
                <li>{t("landing.guide.xiaomi_step2")}</li>
                <li>{t("landing.guide.xiaomi_step3")}</li>
                <li>{t("landing.guide.xiaomi_step4")}</li>
              </ol>
            </div>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-8 text-center text-xs text-slate-500">
        <p>{t("landing.footer.rights")}</p>
        <div className="mt-2 flex justify-center gap-4">
          <Link to="/about" className="hover:text-slate-300">{t("header.about")}</Link>
          <span>•</span>
          <Link to="/impressum" className="hover:text-slate-300">{t("header.impressum")}</Link>
          <span>•</span>
          <a href="https://github.com/el-j/smart-ring-app" target="_blank" rel="noreferrer" className="hover:text-slate-300">GitHub</a>
        </div>
      </footer>
    </main>
  );
};
