import { useEffect, useState, lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { AppHeader } from "./components/AppHeader";
import { Toast } from "./components/Toast";
import { SettingsModal } from "./components/SettingsModal";
import { usePwaInstall } from "./hooks/usePwaInstall";
import { useToast } from "./hooks/useToast";
import { useTranslation } from "./hooks/useTranslation";

const LandingPage = lazy(() => import("./pages/LandingPage").then((m) => ({ default: m.LandingPage })));
const DashboardPage = lazy(() => import("./pages/DashboardPage").then((m) => ({ default: m.DashboardPage })));
const AboutPage = lazy(() => import("./pages/AboutPage").then((m) => ({ default: m.AboutPage })));
const ImpressumPage = lazy(() => import("./pages/ImpressumPage").then((m) => ({ default: m.ImpressumPage })));

const PageLoader = ({ text }: { text: string }) => (
  <div className="flex flex-1 items-center justify-center bg-slate-950">
    <div className="flex flex-col items-center gap-4">
      <div className="relative flex h-16 w-16 items-center justify-center">
        <div className="absolute h-full w-full rounded-full border-4 border-slate-800" />
        <div className="absolute h-full w-full animate-spin rounded-full border-4 border-t-blue-500 border-r-transparent border-b-transparent border-l-transparent" />
        <div className="absolute h-10 w-10 animate-ping rounded-full bg-blue-500/20" />
        <span className="text-xl">💍</span>
      </div>
      <p className="animate-pulse text-sm font-medium tracking-wide text-slate-400">{text}</p>
    </div>
  </div>
);

const App = () => {
  const { canInstall, install } = usePwaInstall();
  const { toast, showToast } = useToast();
  const [isBackendMode, setIsBackendMode] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem("app_theme") || "slate");
  const { t } = useTranslation();

  const isStandalone = window.matchMedia("(display-mode: standalone)").matches ||
    Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);

  useEffect(() => {
    fetch("/api/databases", { signal: AbortSignal.timeout(2000) })
      .then((res) => {
        const isJson = res.headers.get("content-type")?.includes("application/json");
        if (res.ok && isJson) setIsBackendMode(true);
      })
      .catch(() => {});
  }, []);

  const onInstall = () => {
    install().then((accepted) => {
      if (accepted) showToast(t("common.success"), t("common.pwa_installed"));
    }).catch(console.error);
  };

  const changeTheme = (newTheme: string) => {
    setTheme(newTheme);
    localStorage.setItem("app_theme", newTheme);
  };

  const modeText = isBackendMode ? t("backend.title") : t("header.local_mode");

  const themeClass = theme === "indigo"
    ? "bg-indigo-950/20 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-950/30 via-slate-950 to-slate-950"
    : theme === "teal"
    ? "bg-teal-950/20 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-teal-950/30 via-slate-950 to-slate-950"
    : "bg-slate-950";

  return (
    <div className={`flex h-full flex-col overflow-hidden ${themeClass} text-slate-100`}>
      <AppHeader
        canInstall={canInstall}
        onInstall={onInstall}
        modeText={modeText}
        isLiveMode={isBackendMode}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />
      <Suspense fallback={<PageLoader text={t("common.loading")} />}>
        <Routes>
          <Route path="/" element={isStandalone ? <Navigate to="/app" replace /> : <LandingPage />} />
          <Route path="/app" element={<DashboardPage onToast={showToast} isBackendMode={isBackendMode} />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/impressum" element={<ImpressumPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      <Toast state={toast} />
      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} theme={theme} onChangeTheme={changeTheme} />
    </div>
  );
};

export default App;
