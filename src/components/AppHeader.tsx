import { Link, NavLink, useLocation } from "react-router-dom";
import { useTranslation } from "../hooks/useTranslation";
import type { Locale } from "../utils/i18n";

interface AppHeaderProps {
  canInstall: boolean;
  onInstall: () => void;
  modeText: string;
  isLiveMode: boolean;
  onOpenSettings: () => void;
}

export const AppHeader = ({ canInstall, onInstall, modeText, isLiveMode, onOpenSettings }: AppHeaderProps) => {
  const { locale, setLocale, t } = useTranslation();
  const location = useLocation();
  const isStandalone = window.matchMedia("(display-mode: standalone)").matches ||
    Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
  const isDashboard = location.pathname === "/app";

  return (
    <header className="z-10 flex items-center justify-between border-b border-slate-800/80 bg-slate-900/90 px-6 py-4 shadow-lg backdrop-blur-md">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-teal-500 shadow-lg shadow-blue-500/20">
          <i className="fa-solid fa-ring animate-pulse text-lg text-white" />
        </div>
        <div>
          <h1 className="flex items-center gap-2 text-base font-bold tracking-tight text-white">
            {t("header.title")}
            <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-400">v3.2 PWA</span>
          </h1>
          <p className="text-xs text-slate-400">{t("header.subtitle")}</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <nav className="hidden items-center gap-2 text-xs md:flex">
          {/* Only show landing link if in browser mode and not on dashboard */}
          {!isStandalone && !isDashboard && (
            <>
              <NavLink to="/" end className={({ isActive }) => `rounded-lg border px-3 py-2 transition ${isActive ? "border-indigo-500 bg-indigo-500/20 text-indigo-300" : "border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"}`}>
                {t("header.landing")}
              </NavLink>
              <NavLink to="/app" className={({ isActive }) => `rounded-lg border px-3 py-2 transition ${isActive ? "border-indigo-500 bg-indigo-500/20 text-indigo-300" : "border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"}`}>
                {t("header.dashboard")}
              </NavLink>
              <NavLink to="/about" className={({ isActive }) => `rounded-lg border px-3 py-2 transition ${isActive ? "border-indigo-500 bg-indigo-500/20 text-indigo-300" : "border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"}`}>
                {t("header.about")}
              </NavLink>
              <NavLink to="/impressum" className={({ isActive }) => `rounded-lg border px-3 py-2 transition ${isActive ? "border-indigo-500 bg-indigo-500/20 text-indigo-300" : "border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"}`}>
                {t("header.impressum")}
              </NavLink>
            </>
          )}

          {/* In Dashboard/App mode, show simplified controls */}
          {(isStandalone || isDashboard) && (
            <>
              <div className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-indigo-300 font-semibold">
                <i className="fa-solid fa-chart-line mr-1.5" />
                {t("header.dashboard")}
              </div>
              {!isStandalone && (
                <NavLink to="/" end className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-slate-200 hover:bg-slate-700">
                  <i className="fa-solid fa-home mr-1.5" />
                  {t("header.landing")}
                </NavLink>
              )}
            </>
          )}

          <Link to="https://github.com/el-j/smart-ring-app" target="_blank" rel="noreferrer" className="rounded-lg border border-blue-500/20 bg-blue-500/10 px-3 py-2 text-blue-300 hover:bg-blue-500/20">
            GitHub
          </Link>
        </nav>

        {/* Settings Button */}
        <button
          type="button"
          onClick={onOpenSettings}
          className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
        >
          <i className="fa-solid fa-cog text-slate-400" />
          <span>{t("settings.title")}</span>
        </button>

        {/* Quick Language selector dropdown */}
        <div className="rounded-lg border border-slate-700 bg-slate-850 px-2 py-1">
          <select
            value={locale}
            onChange={(e) => setLocale(e.target.value as Locale)}
            className="bg-transparent text-xs font-semibold text-slate-200 outline-none cursor-pointer"
          >
            <option value="de" className="bg-slate-900 text-slate-200">DE</option>
            <option value="en" className="bg-slate-900 text-slate-200">EN</option>
            <option value="fr" className="bg-slate-900 text-slate-200">FR</option>
            <option value="es" className="bg-slate-900 text-slate-200">ES</option>
          </select>
        </div>

        <button
          type="button"
          onClick={onInstall}
          className={`${canInstall ? "flex" : "hidden"} items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-700`}
        >
          <i className="fa-solid fa-cloud-arrow-down text-emerald-400" /> {t("header.install")}
        </button>

        <div
          className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${
            isLiveMode
              ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
              : "border-blue-500/20 bg-blue-500/10 text-blue-400"
          }`}
        >
          <span
            className={`h-2 w-2 animate-ping rounded-full ${
              isLiveMode ? "bg-emerald-400" : "bg-blue-400"
            }`}
          />
          <span>{modeText}</span>
        </div>
      </div>
    </header>
  );
};
